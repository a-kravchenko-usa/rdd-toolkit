# 002-openai-codex-integration — Technical Plan

Status of this document: **Revision 2** (2026-12-15) against [01-spec.md](./01-spec.md) Revision 4, **approved by the Product Owner** with the refinements of the Plan review (D8 to D11), which this revision incorporates. Companions: [02-research.md](./02-research.md) (evidence) and [02-experiments.md](./02-experiments.md) (proposed real-agent runs, not authorized).

Every claim that matters is marked with what it rests on:

- **[Verified]** read in this repository's code or checked on this machine.
- **[Source]** read in Codex's source at `rust-v0.178.0`, or in a vendor's documentation, and not observed running.
- **[Design]** proposed here.
- **[Needs run]** an assumption that only a real agent can confirm, with the experiment that tests it.

No Codex behavior has been observed running. No model was called to write this plan.

## 1. Summary

Most of the work is not about Codex. The adapter itself is small: a folder, a prompt syntax and three argument forms. The substantial work is in three places where the current code assumes one agent or one moment:

1. **Core can create a manifest but not extend one.** Adding and completing an integration needs a new, guarded operation.
2. **`rdd update` admits a Skill only at its own distributed path** ([admission.ts:569](../../../../../packages/core/src/update/admission.ts)). It needs one narrow new rule.
3. **Studio resolves a single agent**, and several messages and controls inherit that. Most seriously, the effort Change control reads one adapter for all terminals ([WorldLayout.tsx:351](../../../../../apps/studio/src/page/WorldLayout.tsx)), so without a change it would paste Claude Code's `/effort` into a Codex session.

Slices 1 to 3 depend on no unverified Codex behavior. How a Skill is invoked from the initial prompt does, so **nothing that sends a prompt to Codex is implemented until gate G-1 has passed**: Slice 4 waits for the Skill invocation experiments, and Slice 5 additionally for the effort and model experiments (§9).

## 2. Architectural & Domain Changes

### 2.1 Adapter contract

**[Verified]** The contract already separates what is needed: `contribute`, `invocation.commandPrompt`, `refusePrompt`, `sessionChoices`, `effortChange`, `sessionIdentity` ([contract.ts](../../../../../packages/agents/src/contract.ts)). **[Design]** It gains four optional members and no new layer:

| Member | On | Purpose | Claude Code | Codex |
|---|---|---|---|---|
| `skillsRoot?: string` | adapter, passed through to Core's `IntegrationSource` | Declares that the adapter installs byte-identical copies of distributed Skills at `<root>/<name>/SKILL.md` (used by update admission, §3.2) | omitted: its Skills are at their distributed paths | `.agents/skills` |
| `modelInput?: { arguments(id: string): readonly string[] \| undefined }` | invocation | A typed model id. Pure; returns `undefined` for an id it refuses | omitted: keeps its declared list | `--model=<id>` for ids matching `^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$` |
| `continuationHint?: string` | invocation | Words shown when the adapter has no `sessionIdentity` | omitted | names `codex resume` |
| `commandNotice?(command, text): string \| undefined` | invocation | An informational line for the letter. Never blocks Send and never alters the text | omitted | warns when the text contains a `$name` mention that Codex would read as a further Skill (R5, R23) |

No capability registry, plugin mechanism, agent family or base class is introduced. A control exists in Studio if and only if the member that drives it is declared (FR-020).

### 2.2 The Codex adapter

New file `packages/agents/src/codex.ts`, registered in `registry.ts`.

| Aspect | Design | Rests on |
|---|---|---|
| Identity | id `codex`, display name `OpenAI Codex`, executable `codex` | [Design] |
| Contribution | Each resource of kind `skill`, same bytes, at `.agents/skills/<name>/SKILL.md`, `<name>` taken from the distributed path. Nothing else. No `admits`, no `unmanagedNote` | [Verified] the bundle's Skill paths end `skills/<name>/SKILL.md` |
| Command prompt | `$<command> <text>`, or `$<command>` when the text is empty: the form OpenAI documents. **Implemented in Slice 4, after gate G-1.** Until then the adapter refuses every prompt, so neither the CLI nor Studio can send one | [Source] R4, R22; [Needs run] A1; decision PD-1, §2.4 |
| Argument order | `[-c model_reasoning_effort=<level>] [--model=<id>] -- <prompt>`. No model argument at all for the agent's default | [Source] R1, R15; [Needs run] A1, A5, A7 |
| Prompt refusal | From Slice 4: refuse a single lowercase word and a prompt that begins with `-`, before anything starts | [Design]. Safe whether or not `--` behaves as inferred (R2). Studio's prompts always begin with `$` |
| Efforts | Closed set `low`, `medium`, `high`, `xhigh`. The closed set is load-bearing: Codex accepts unknown values at parse time | [Source] R11; [Needs run] A5 |
| Change control | `effortChange: { prompt: "/model", hint: "Press Enter to open Codex's picker. Choose, then press s to keep it to this session. Enter saves it as your Codex default." }` | [Source] R13. **Ships only if A6 confirms it; otherwise the member is omitted** |
| Continuation | No `sessionIdentity`; `continuationHint` set. No reliable, supported mechanism for obtaining and associating the exact session id has been established within this Story's constraints | [Source] R8, R9 |

### 2.3 Module boundaries

- Core learns no agent name. It gains one operation (completion) and one admission rule, both driven by data from the adapter.
- The CLI learns no agent name. Ids, help text and error messages keep coming from the registry. The one hardcoded product name in CLI help ([agent.ts:22](../../../../../apps/cli/src/commands/agent.ts)) becomes agent-neutral.
- Studio keeps exactly one module that imports `@rdd-toolkit/agents` (`server/commands.ts`, already guarded). The page receives declarations over the channel and names no model, flag or agent.

### 2.4 Deterministic Skill selection

Two separate questions. A good answer to the first does nothing for the second.

**Question 1: can a command select the project's `rdd-plan` when another enabled Skill is also called `rdd-plan`?**

| Form | What Codex's source does | Documented by OpenAI? |
|---|---|---|
| `$rdd-plan …` | Selects the Skill only if exactly one enabled Skill has the name. With two, it selects **neither** (R4) | **Yes** (R22) |
| `[$rdd-plan](/abs/path/to/SKILL.md) …` | Selects by path, whatever the count, with no fallback to the name. Spaces in the path are fine; a `)` in the path breaks it (R20) | **No.** Present in the source and its unit tests, and absent from the documentation read (R21) |

So a mechanism that would be deterministic exists, and it is undocumented. D8 excludes undocumented mechanisms. **The plan therefore uses `$rdd-plan` and treats the collision as a limitation.** This is put to the Product Owner as **PD-1** at gate G-1, with the results of A3 and A4 in hand:

- **(a) Default, within the approved constraints:** ship the documented form and document the limitation. No change to anything else in this plan. AC-037 is then met only by the Product Owner's acceptance of the limitation.
- **(b) Only by an explicit exception:** use the path-qualified form. `commandPrompt` would additionally receive the recorded Skill's absolute path, the absolute path would appear in the letter's preview and in the process arguments, and a project path containing `)` would fall back to (a).

PD-1 is decided before Slice 4 starts, so neither answer causes rework.

**Decided by the Product Owner on 2026-12-16: (b), with no fallback** ([spec D12](./01-spec.md#13-approved-product-owner-decisions)), on the results of A3 and A4 ([log](./03-implementation-log.md#experiment-a-i-on-a-real-codex-2026-12-16)). Where option (b) above says a path containing `)` would fall back to (a), the decision replaces that: **such a dispatch is refused with a message that names the reason.** Consequences for Slice 4.2:

- The invocation is composed in the Codex adapter only, from the project's canonical absolute path and the recorded Skill's path. The preview and the dispatch use the same composition.
- A path that the syntax cannot carry is refused before anything starts. From source at `rust-v0.178.0`: the path ends at the first `)`, surrounding whitespace is trimmed, and there is no escaping, percent-decoding or angle-bracket form. Whether a relative path would match was not established, so none is used.
- A link whose path matches no Skill selects nothing, with no fallback to the name inside Codex either.

**Compatibility risk.** The syntax is not in OpenAI's documentation. It is verified by a real run on `0.178.0` only, with a space in the path and without other special characters. It is re-verified before a newer Codex version is stated as supported; a change would show up as a command that runs without its Skill loaded.

#### Codex compatibility contract for command dispatch

Approved by the Product Owner on 2026-12-16 ([spec D12, D14](./01-spec.md#13-approved-product-owner-decisions)). Slice 4 implements and tests it; Slice 6 states it to users.

1. A command is sent to Codex only as a path-qualified reference to the project's recorded Skill file. There is no plain-name form and no fallback to one.
2. When the adapter cannot construct that reference unambiguously, it refuses before any process is started. The known case is a project whose absolute path contains `)`.
3. The refusal explains the reason and offers renaming the directory as one possible workaround. The Toolkit never renames or modifies a project directory.
4. Only Codex command dispatch is affected. Everything else in the same project keeps working, including a send to Claude Code, document editing and terminals.
5. Deterministic tests cover a refused path, and accepted paths with spaces and with other special characters that the syntax can carry.
6. The syntax is undocumented by OpenAI and verified on `0.178.0`. It is re-verified before a newer Codex version is stated as supported.
7. Codex is always started with `--no-daemon`, by the adapter, for a session started from Studio and for `rdd agent codex` ([spec D15](./01-spec.md#13-approved-product-owner-decisions)). Without it, a task keeps running in Codex's shared background server after its terminal has been closed. Verified on `0.178.0`; a Codex that does not know the option refuses to start, and the behavior is re-verified with the syntax on an upgrade.
8. What ending the terminal does not do: a command that Codex had already started when the terminal was closed is not killed and runs to its own end. Codex takes no further step after it.

**Question 2: can we stop `$rdd-implement` in the user's own instructions from loading that Skill?**

No supported way was found. Codex scans the whole text for `$` tokens, including after a path-qualified reference and inside backticks, and no escape, flag or configuration key that turns the scan off was found (R23). The only ways left would alter the text or the user's configuration, which D8 excludes. **The plan keeps the warning:** `commandNotice` names the mention in the letter before Send, Send stays enabled, the text is sent byte for byte, and the limitation is documented. A8 confirms the behavior.

## 3. Persistence Changes

The manifest format stays at version 1. No new file, no new field, no migration.

### 3.1 Adding and completing an integration (FR-005, FR-006, BR-06)

`rdd init --agent <ids>` on a project with a valid manifest enters a new Core operation, `completeIntegrations`, in place of today's refusal. Without `--agent`, nothing changes.

**The unit of decision is one contributed file of one selected integration.** The manifest record is read first, and it alone decides which column applies:

| On disk | Path **not recorded** for this integration | Path **recorded** for this integration |
|---|---|---|
| Absent | Create, then record | Leave absent. Report as *missing, not repaired* |
| Regular file, expected bytes | Record. No write | Nothing to do |
| Regular file, other bytes | **Conflict.** Refuse the whole operation | Leave as is. Report as *changed, not repaired* |
| Link, non-file, case-only variant, unverifiable parent | **Conflict.** Refuse the whole operation | Leave as is. Report as *changed, not repaired* |

Refused before any of that: an invalid manifest; a methodology version other than the bundled one; a record for a selected integration that names a path its adapter does not contribute or disagrees in kind, size or checksum; a contributed path that equals, or differs only by case from, a path recorded for the core or for another integration.

The boundary with repair is therefore structural: **no code path writes to a path that has a record.** There is nothing to switch on later by accident.

**Order of a run**

1. Examine the manifest; compare versions; verify the bundle; resolve the selected adapters' contributions.
2. Classify every contributed file of every selected integration with the existing `classifyPlan` and listings. Any conflict ends here, for all selected ids together.
3. `--dry-run` prints the plan and ends. A run with nothing to create or record prints the outcome and ends. Neither takes a lock or writes.
4. Acquire the existing coordination state `.rdd/update.lock`, so a completion and a confirmed `rdd update` exclude each other. Classify again under the lock.
5. Prepare the manifest text: existing records unchanged, new records inserted in sorted order, `methodologyVersion` and `toolkitVersion` copied as they were, serialized with the existing serializer.
6. Create directories and files with the existing exclusive `installFile` (link from a temporary file; it cannot replace anything).
7. Recheck the files being recorded without a write and the manifest's exact bytes, then replace the manifest. **This is the commit point.**
8. Release the lock on every ending.

**Interruption.** Before step 7, the manifest is the old one and any created file is unrecorded and byte-identical, which is the *record, no write* cell. Rerunning the command finishes the job. No journal and no rollback are needed.

**Determinism.** For the same Toolkit, completing from any partial state yields the manifest a full installation yields. A second run classifies everything as recorded and writes nothing.

**Exit codes.** 0 when the run completed or nothing was needed, including when recorded files are reported as missing or changed (they are listed, with a pointer to `rdd validate`). 1 for a refusal or failure. No new code.

**One side effect, stated.** The manifest is rewritten in the Toolkit's canonical form, so a manifest that a user reformatted by hand keeps its records and loses its custom whitespace. `rdd update` already behaves this way.

### 3.2 Updates at a second location (FR-008)

**[Verified]** Today a contributed Skill whose path is not a bundled path is refused. **[Design]** One rule is added to admission, before that refusal. A contributed file is admitted as a bundle pass-through at a second location only if all hold:

1. the adapter declares `skillsRoot`, and the root passes the existing global restrictions (valid logical path, outside `knowledge/` and `.rdd/`, no version-control name);
2. the path is exactly `<skillsRoot>/<name>/SKILL.md`;
3. exactly one bundled resource of kind `skill` ends in `/<name>/SKILL.md`;
4. kind and bytes equal that resource.

So the set of paths an update can write grows by exactly *(declared roots) × (bundled Skill names)*, and the bytes it can write there are exactly bytes it could already write. The adapter's `admits` rule is not involved and cannot admit a Skill. The overlap check, decision rules, plan identifier, confirmation and apply path are unchanged. The accepted location set of methodology `2.2.0` is unchanged, because it is computed from bundled paths.

### 3.3 Ownership, and a later agent on `.agents/skills/` (NFR-005)

Ownership stays what it is: **a path is recorded for at most one owner**, enforced by the manifest schema and now also checked before completion writes.

If a later agent also reads `.agents/skills/`, this design neither helps nor blocks it. Codex's files there are byte-identical to the distribution, with nothing Codex-specific added inside the folders (no `agents/openai.yaml`, no rewritten frontmatter), so they would be usable as they are. Letting two integrations *record* the same path would be a new decision, about shared ownership and what removal means, and belongs to that agent's Story. Today the second integration would be refused with a message naming the path, which is the safe behavior. Nothing is built for it now.

## 4. API & Backend Changes (Studio server)

Changes to the authenticated channel messages. All keep exact-key validation.

| Message | Today | Change |
|---|---|---|
| `commands` (to page) | one `agent`, one `choices`, one `effortChange`, one command list | `agents`: one entry per offered integration, each with its own command availability and declared capabilities; `lastAgent`: the id last sent to from this instance, or `null` |
| `conversations` (in it) | filtered to the one agent | each carries its agent id |
| `preview` (from page) | no agent | required `agent` |
| `dispatch` (from page) | no agent; model and effort as declared ids | required `agent`; a new destination field for a typed model id (absent or `null` means the agent's default), accepted only when that adapter declares `modelInput` and validated by the adapter |
| `dispatch-result` started | no agent | carries the agent id |
| terminal session details | target, effort, resumed | adds the agent id |

Server rules:

- `agent` must be an offered integration at the moment of dispatch, re-read from the manifest. Otherwise the existing `command-unavailable` refusal. The server never substitutes another agent.
- A continuation must belong to the requested agent. The conversation book already stores the agent id **[Verified]**.
- `lastAgent` is in memory only, set after a confirmed start. It is not persisted.
- Detection stays where it is today, inside dispatch **[Verified]**. No detection is added to the periodic manifest reading, to startup or to page load (FR-015). This matters concretely: on a Mac with a revoked Codex build, one detection is one system malware alert.

## 5. User Interface Changes

All inside the existing letter and terminal cloud. No new screen, object or route.

- **One offered agent:** the letter renders as it does today, pixel for pixel in intent and with the same controls.
- **Two offered agents:** a row of two choices above *where it runs*. Before the first send of the instance neither is selected and Send is disabled with the words "Choose an agent". Afterwards `lastAgent` is preselected if it is offered.
- **Changing the agent** resets model, effort and destination to their defaults, bumps the preview revision and requests a new preview. The revision bump is required: previews are matched by revision only **[Verified]**, so without it a late answer for the other agent would be accepted.
- **Model:** a list for an adapter with `sessionChoices.models` (Claude Code, unchanged); for an adapter with `modelInput`, an empty text field whose empty state is the agent's default. No suggestions and no list.
- **Effort:** the existing picker, fed by the chosen agent's declared efforts.
- **Continuation:** the existing list, filtered to the chosen agent; for an adapter without `sessionIdentity`, one line with its `continuationHint` instead.
- **Additional-mention warning:** one line in the letter, from the chosen adapter's `commandNotice`, updated with the preview. It names the mention and does not disable Send.
- **Story actions board:** a Run is withheld for availability only if the command is unavailable for every offered agent. The letter then shows the per-agent reason.
- **Change control:** looked up by the terminal's own agent id. A terminal whose agent declares no `effortChange` shows none.

## 6. Cross-Cutting Requirements

| Obligation | How it is met |
|---|---|
| Local-first | No network access is added |
| Version control independence | No new use of Git. Codex's own different defaults in non-Git folders are documented, not detected |
| Methodology authority | Skill bytes are copied, never rewritten. `commandNotice` is a fact about Codex's parser and says nothing about stages |
| Filesystem truth | Completion reports missing and changed recorded files as such; it does not describe the integration as installed |
| Knowledge integrity | Completion and update cannot address `knowledge/` (existing reserved-root rules); no user file is replaced by completion |
| Independent versioning | Completion refuses at any methodology version other than the bundled one and copies the recorded version unchanged |
| Agent independence | No credential handling; Codex's own login; the only configuration-class argument is the one approved in D2 |
| Shared Core | CLI is a thin caller of `completeIntegrations`. Studio does not install anything |
| Project isolation | Unchanged |
| Sandbox isolation | Nothing from `apps/sandbox/` is imported |
| Distribution integrity | The adapter ships in the same package; inventory and statement changes are delivered in slice 6 and need their existing Product Owner approvals |
| Affected data | Project manifest (format unchanged); files under `.agents/skills/`; Studio in-memory `lastAgent`. No personal data. No project-defined data classifications exist |
| Registries | No new Issue. [Q-006](../../ISSUES.md) is expected to be addressed; its status changes only at Reconcile. No `Known Behavior` decision applies |
| Product Methodology obligations | None defined |
| Show-Runners | None configured; no independent review is required |

## 7. Plan Investigations: findings

| ID | Answer | Basis | What remains |
|---|---|---|---|
| **I-1** Skill from the initial prompt | Likely yes. The argument reaches Codex as plain text and `$rdd-plan` in plain text selects the Skill when the name is unique | [Source] R1, R4, R6, R25 | [Needs run] A1: whether Skills are loaded before the queued message is resolved (R7); A2: the same without Git. **Gate G-1, before Slice 4** |
| **I-2** Model selection | Decided (D9): the agent's default plus manual model id entry. See §8 | [Source] R15 | [Needs run] A7, the exact argument form. Gate G-2 |
| **I-3** Exact continuation | **No reliable, supported mechanism has been established within this Story's constraints.** No option to choose a new session's id was found in this release; Codex prints the id on exit, in the terminal, and Studio does not read terminal output for it. Shipping without Studio-managed continuation is accepted (D8) | [Source] R8, R9 | Nothing blocking. Not a claim that continuation is impossible |
| **I-4** Effort override | Designed as approved. Unknown values would not be rejected by Codex, so the closed set must be enforced by us, and is | [Source] R11, R12 | [Needs run] A5: it takes effect and leaves `config.toml` unchanged. Gate G-2 |
| **I-5** Does `/model` save a default? | **Both.** Enter takes a path that saves the choice as the user's default; `s` applies it to the session only. The existing Change control fits, with a hint that says so | [Source] R13 (`s`), Inferred (Enter) | [Needs run] A6, no model call. If `s` also saves, Codex gets no Change control. Gate G-2 |
| **I-6** Safe manifest completion and second-location updates | Resolved: §3.1 and §3.2 | [Verified] against Core's current code | Nothing. No experiment needed |
| **I-7** Smoke test design and isolation | Resolved as a protocol: separate `CODEX_HOME` and `CLAUDE_CONFIG_DIR`, auto memory off for the launch, and a fresh copy of the project folder at each handoff. See [02-experiments.md](./02-experiments.md) | [Source] R16, R24, C1 to C6 | [Needs run] C4: that the isolated Claude session does not list `~/.claude/CLAUDE.md`. A precondition checked before the first model call, with a fallback and a stop rule |

### Findings that were not in the list

1. **An enabled Skill with the same name disables a Codex command silently.** Treated in §2.4, question 1. No such Skill exists on this Mac.
2. **A user's own words can load a second Skill.** Treated in §2.4, question 2.
3. **Without Git, the project folder itself is the root for both Skills and `AGENTS.md`.** Parent folders are not searched, and a project marked untrusted in Codex gets no `AGENTS.md`. From source (R24, R26); verified by A2 before Slice 4 (AC-039).
4. **Once `codex` is registered, any test that detects agents with the machine's real `PATH` would run the real `codex`.** **[Verified]** one installed-package helper builds its `PATH` from Node's directory ([commands-run.ts:71](../../../../../tools/distribution/src/commands-run.ts)), and on this Mac `/opt/homebrew/bin` holds both `node` and `codex`. Closed in Slice 1, before the adapter is registered.

## 8. Model selection strategy (D9, approved)

**The agent's default, plus an optional field to type a model id.**

- Agent default: no model-selection argument is passed at all.
- Typed id: one argument value, `--model=<id>`, built and validated by the adapter (form confirmed by A7).
- Not built: a catalog of Codex models, background discovery, parsing of `codex debug models`, any change to persistent configuration, any fallback to another model.
- Model availability, and whether a model supports the chosen effort, are validated by Codex and reported by it in the terminal.
- Claude Code keeps its declared list, unchanged.

The alternatives considered were an adapter-declared list (ids are versioned and retire, and availability depends on the account) and discovery through `codex debug models` (a debugging command with no stability promise, which would make the Toolkit parse agent output).

## 9. Delivery slices, dependencies and gates

The seven slices and their boundaries, for `/rdd-tasks` to decompose. Each ends in something demonstrable.

| Slice | Delivers | Demonstrated by | Depends on slices | Real-agent gate |
|---|---|---|---|---|
| **1. Codex in a new project** | Test isolation first; then the adapter without any prompt support, registration, `init`, `adopt`, `validate`, `agents`, and `agent codex` without a prompt | Integration tests | — | **None** |
| **2. Add and complete** | `completeIntegrations`, CLI output and messages, the adopt message | SC-003, SC-005 | 1 | **None** |
| **3. Update** | The second-location admission rule | SC-004 | 1 | **None** |
| **4. Studio command dispatch, two agents** | The Codex invocation form, `agent codex --prompt`, per-agent messages, availability, agent choice, sending, the additional-mention warning, per-terminal association | Integration and component tests | 1 | **G-1** |
| **5. Studio, Codex capabilities** | Effort, typed model id, continuation hint, Change control if A6 allows | SC-001, SC-002, SC-006 | 2, 4 | **G-2** |
| **6. Package and statements** | Inventory, README, disclosures and limitations, installed-package checks | AC-027, AC-033 (documents) | 1 to 5 | None of its own |
| **7. Real-agent acceptance** | The **Real agent** criteria, recorded | Group B | 6 | **G-3** |

```
1 ──┬── 2 ─────────────┐
    ├── 3 ─────────────┼── 6 ── G-3 ── 7
    └── G-1 ── 4 ── G-2 ── 5
```

**Gates.** A gate is open only on recorded results of real runs. None has run.

- **G-1, before Slice 4.** Experiments A0, A1, A2, A3, A4 and A8. Open when the intended Skill runs from the initial prompt in a folder without Git, `AGENTS.md` is discovered there, and the Product Owner has decided PD-1. If A1 fails, a supported alternative is investigated and its implications are reported before any of Slice 4 is implemented. A limitation imposed by Codex for non-Git folders is reported, not designed around. A3, A4 and A8 are before Slice 4 because their outcomes bear on the invocation form and on what the letter shows.
- **G-2, before Slice 5.** Experiments A5, A6 and A7. Open when the effort override and the typed model argument are confirmed and A6 is recorded. They decide values and one control inside Slice 5 and cannot change Slice 4.
- **G-3, before Slice 7.** P-1, authorization for Group B (P-2) and the isolation preconditions (P-3).

While G-1 is closed, Slices 1, 2 and 3 proceed normally.

## 10. Test Scenarios

Surface classification: **user-facing feature, persistence touched**. Budget: 6 scenarios, all deterministic, with fixture executables named `codex` and `claude` on a closed `PATH`. They prove Toolkit behavior and are never evidence of Codex compatibility (NFR-007).

### SC-001: First Codex project, from init to a sent command [Happy Path]
- **Target Surface:** CLI and Studio server
- **Precondition:** Empty temporary folder that is not a Git repository. A fixture `codex` that records its arguments and working directory is the only agent executable on the search path.
- **Steps:**
  1. Run `rdd init --agent codex`, then `rdd validate`, then `rdd agents`.
  2. Start Studio on the project and dispatch New Story to `codex` with the text `Add a  login page`, the agent's default model and the agent's default effort.
  3. Dispatch New Story to `codex` again, with effort `high` and typed model `some-model-1.2`.
- **Expected Result (Pass/Fail Oracle):** Every distributed Skill exists under `.agents/skills/` with distributed bytes and is recorded under `codex`; no `.claude/`, `CLAUDE.md` or `.codex/` exists; validate reports no error; agents shows `codex` available. In step 2 the fixture received, in the project root, exactly `--` and the invocation of `rdd-specify` in the form settled at G-1 followed by `Add a  login page`, and **no model or effort argument**. In step 3 it received exactly `-c`, `model_reasoning_effort=high`, `--model=some-model-1.2`, `--` and the same prompt.

### SC-002: Two agents in one project [Happy Path]
- **Target Surface:** CLI, Studio server and page
- **Precondition:** A project initialized with `claude-code`, containing a Knowledge document. Fixture `claude` and `codex` on the search path.
- **Steps:**
  1. Record digests of every file. Run `rdd init --agent codex`.
  2. Open a letter for Plan on a Story. Read its state before choosing an agent. Choose `codex`, type `keep $rdd-implement easy later`, read the letter, then Send. Open a second letter.
  3. In the second letter choose `claude-code` and Send with model `opus`.
- **Expected Result (Pass/Fail Oracle):** After step 1 only `.agents/` files were added and only the manifest changed, with the `claude-code` record identical. In step 2 Send is disabled until an agent is chosen; before Send the letter shows a warning that names `$rdd-implement` and Send is enabled; the fixture received the typed text byte for byte; the second letter opens with `codex` preselected and states that continuing from Studio is not available, naming `codex resume`. Step 3 starts `claude` with exactly the argument list a Claude Code-only project produces today and shows no Codex warning. Each terminal carries its own agent id, and a Change control, where shown, holds that agent's declared command.

### SC-003: Completing an integration without repairing it [Edge Case]
- **Target Surface:** CLI
- **Precondition:** A project adopted with `--agent codex` in which, at adoption, two Skills were present and identical (therefore recorded) and the rest were absent. After adoption: one recorded Skill is deleted, the other recorded Skill is edited, and one unrecorded Skill is put in place by hand with distributed bytes.
- **Steps:**
  1. Run `rdd init --agent codex --dry-run`.
  2. Run `rdd init --agent codex`.
  3. Run it again.
- **Expected Result (Pass/Fail Oracle):** Step 1 writes nothing and lists the creations and the one record-without-write. Step 2 creates exactly the absent unrecorded Skills, records them and the hand-placed one without rewriting it (same inode), leaves the deleted file absent and the edited file unchanged, keeps both old records identical, and names both files as not repaired. Step 3 changes no byte, including the manifest.

### SC-004: One update for both integrations [Edge Case]
- **Target Surface:** CLI
- **Precondition:** A constructed project at an earlier supported methodology version recording `claude-code` and `codex`, unmodified except one Codex Skill that the user edited and that the bundled methodology also changes. A second copy of the same project without the edit.
- **Steps:**
  1. Run `rdd update` on the edited project.
  2. Run `rdd update` on the unedited copy, then confirm with the printed plan id.
- **Expected Result (Pass/Fail Oracle):** Step 1 reports a conflict naming the Codex Skill and writes nothing. Step 2 previews replacements under both `.claude/skills/` and `.agents/skills/` in one plan; after confirmation both sets equal the distributed bytes and the manifest equals the one a fresh `rdd init --agent claude-code,codex` writes.

### SC-005: Interrupted completion and a competing update [Offline]
- **Target Surface:** CLI and Core
- **Precondition:** A project initialized with `claude-code`. A filesystem seam that interrupts the run after three Codex Skills have been published and before the manifest is replaced.
- **Steps:**
  1. Run `rdd init --agent codex` with the interruption.
  2. Run `rdd init --agent codex` again, without it.
  3. Restore the starting state, create the coordination state of a running update, and run `rdd init --agent codex`.
- **Expected Result (Pass/Fail Oracle):** After step 1 the manifest is byte-identical to the starting one and the three files hold distributed bytes. Step 2 finishes, and its manifest is byte-identical to that of an uninterrupted run. Step 3 is refused as exclusive access not available, creates nothing and leaves the other run's state in place.

### SC-006: Refusals start nothing and change nothing [Guard]
- **Target Surface:** CLI and Studio server
- **Precondition:** A project initialized with `claude-code`, in which `.agents/skills/rdd-plan/SKILL.md` exists with the user's own content. A second project that records `codex`. An execution counter on every fixture.
- **Steps:**
  1. In the first project, run `rdd init --agent codex`.
  2. In the second project: start Studio, leave a page connected while the periodic reading runs several times, and read the execution counter.
  3. Dispatch to `codex` with typed model `--yolo`, then with effort `ludicrous`, then with valid choices while the fixture fails its version query.
  4. Make the fixture answer its version query and then exit with status 1 as soon as it is started. Dispatch with typed model `no-such-model`.
- **Expected Result (Pass/Fail Oracle):** Step 1 is refused naming the conflicting path; the whole project is byte-identical, with no other Codex Skill created. In step 2 the counter is zero. In step 3 the first two are refused before any process starts and the third is refused as agent not usable after exactly one version query; no session is started in any case. In step 4 exactly one session is started, with `--model=no-such-model`, and **no second session follows** with another model or with none.

## 11. Verification mapping

Layers: **U** unit, **I** integration or process test, **C** page component test, **G** guard, **SC** scenario, **RA** real-agent run from [02-experiments.md](./02-experiments.md), **R** recorded review.

| FR | Verified by | AC | Verified by |
|---|---|---|---|
| FR-001 | U conformance, I CLI messages | AC-001 | SC-001 |
| FR-002 | U adapter, SC-001 | AC-002 | I init dry-run; I no process started |
| FR-003 | RA A2, B1 | AC-003 | I init conflict; I unrelated Skill untouched |
| FR-004 | SC-001, I init matrix | AC-004 | SC-002; I reverse direction |
| FR-005 | U classification table, SC-002, SC-003, SC-005 | AC-005 | SC-003 step 1; I add preview |
| FR-006 | U refusal table, SC-003, SC-006 | AC-006 | U one case per refusal row; SC-006 |
| FR-007 | I adopt | AC-007 | I adopt, both halves |
| FR-008 | U admission accept and refuse per rule, SC-004 | AC-008 | SC-004; I project without `codex` |
| FR-009 | I validate | AC-009 | I validate clean and after deletion |
| FR-010 | I agents | AC-010 | I agents, three states |
| FR-011 | U prompt rules, I `agent codex` | AC-011 | I process test |
| FR-012 | U invocation form, C warning, RA A1, A2, A3, A4, A8, B1, B4 | AC-012 | U refusal; I exact argv |
| FR-013 | I server availability | AC-013 | RA B1 |
| FR-014 | C letter, SC-002 | AC-014 | SC-002; C one-agent letter |
| FR-015 | SC-006 | AC-015 | I per-agent availability; C board union |
| FR-016 | I dispatch of all nine commands, C preview switch | AC-016 | I nine-command table; C re-preview |
| FR-017 | U argument forms, SC-001, SC-006, RA A5, A7, B3 | AC-017 | SC-006 |
| FR-018 | C control per terminal, RA A6, B3 | AC-018 | U, SC-001, SC-006 |
| FR-019 | I no conversation recorded, G no resume argument, C hint, SC-002 | AC-019 | C per-terminal lookup; RA A6, B3 |
| FR-020 | C bare test adapter | AC-020 | I, G and C, SC-002. No real run needed |
| FR-021 | I package content, R statements | AC-021 | C bare test adapter |
| FR-022 | RA B1 | AC-022 | RA B3 |
| FR-023 | RA B2 | AC-023 | I byte comparison of both orders |
| | | AC-024 | I golden argv and manifest bytes captured before slice 1; existing suites |
| | | AC-025 | G no agent-id literal in Core, CLI or Studio sources; R |
| | | AC-026 | G argument allowlist per adapter; I with and without Git |
| | | AC-027 | I distribution contract and installed package |
| | | AC-028 | RA B1 |
| | | AC-029 | RA B1 |
| | | AC-030 | RA B1 |
| | | AC-031 | RA B2 |
| | | AC-032 | RA B2 |
| | | AC-033 | G resource digests equal `2.2.0`; R statements |
| | | AC-034 | I adopt-then-init, zero resources |
| | | AC-035 | U and I for `codex`, `claude-code` and the test adapter |
| | | AC-036 | SC-003 |
| | | AC-037 | RA A3, A4, B4; decision PD-1; R statements |
| | | AC-038 | C warning; I byte-exact argv; SC-002; RA A8, B4; R statements |
| | | AC-039 | RA A2 before Slice 4; RA B1 at acceptance; G no Git use |

NFR-001 and NFR-002 are covered by the AC-026 guards, NFR-003 and NFR-004 by existing guards extended to the new files, NFR-005 by AC-025, NFR-006 by AC-024, NFR-007 and NFR-008 by the separation of fixture and RA evidence.

Gates follow `TEST_METHODOLOGY.md`: the Parent-Slice Gate per slice, run through `npm test` with workspace selection so results are recorded. A full run before any commit that the Onion rules require.

## 12. Existing assertions that will change

NFR-006 requires these to be listed for review. Each changes because a second id exists or because D1 and R3-1 changed approved behavior. None is a weakening, and no Claude Code behavior assertion is on the list.

| Assertion | Where | Change | Cause |
|---|---|---|---|
| Registry is exactly `["claude-code"]` | `packages/agents/test/boundary.test.ts`, `contract-conformance.test.ts`, `detection.test.ts`, `apps/cli/test/agent-command.test.ts` | Exactly two ids | second id |
| Every shipped adapter defines `admits` and `unmanagedNote` | `contract-conformance.test.ts` | Applies to adapters that contribute a file of their own | second id |
| Agent flags allowed only in `claude-code.ts` | `packages/agents/test/boundary.test.ts` | A closed allowlist per adapter file; for Codex `-c` with the one key, and `--model` | D2 |
| `supported: claude-code` in messages and help | `apps/cli/test/init.test.ts`, `adopt.test.ts`, scenario suites, `packages/agents/test/session.test.ts` | Both ids | second id |
| Exact `rdd agents` output | CLI suites, `tools/distribution/test/matrix.test.ts`, `scenarios.test.ts` | Two lines, column widths follow | second id |
| `--agent` on an initialized project is refused as unsupported | CLI init suites | Replaced by the completion tests. `adopt` stays refused, with a new message | D1, R3-1 |
| `replace` is called only from `update/apply.ts`, exactly twice | Core guard G-2 | Still only that module; one more call site for the completion's manifest commit, through a shared function | D1 |
| Channel message shapes | Studio server and page command suites, `commands-harness.ts`, `tools/distribution/src/commands-run.ts` | The `agent` field | FR-014 |
| Package inventory and "Claude Code is the only supported agent" | `tools/distribution/contract/inventory.json`, `required-disclosures.json`, `PLATFORMS.md` | New entries and new statement text, **each presented for approval as those contracts require** | FR-021 |

## 13. Potential Risks & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| A Skill does not run from the initial prompt argument | Low to medium | Gate G-1, before any code that sends a prompt to Codex is written |
| An enabled same-name Skill disables a command | Low (needs a personal `rdd-*` Skill) | A3 and A4, then PD-1; documented either way |
| A mention in the user's words loads another Skill | Medium | Warning before Send, documented, confirmed by A8 and B4 |
| Codex behaves differently in a folder without Git | Low to medium | A2 before Slice 4; a Codex limitation is reported to the Product Owner |
| Codex ships often (0.178.0 was published on 2026-12-15) and an argument form changes | Medium | Very small argument surface. Statements name the verified version; no minimum version is enforced |
| Completion writes something it should not | Low | Classification is a closed table tested cell by cell; creation uses the existing exclusive publish, which cannot replace a file; the only replacement is the manifest |
| Studio regression for Claude Code users | Medium | Golden argument lists and manifest bytes are captured before the adapter is registered and compared at every slice gate (AC-024) |
| A test runs the real `codex` | High if not addressed | Closed first, in Slice 1 |
| Story v3/001 resumes and touches the same files (package inventory, statements) | Medium | Slice 6 re-reads both at the time. No methodology resource is touched here |

**Sandbox: skipped by the Product Owner (D10).** The interface changes extend the approved Studio interaction model. No Sandbox artifact is created.

## 14. Decisions

| Decision | State |
|---|---|
| D8: architecture, with the refinements of the Plan review | Approved 2026-12-15, incorporated in this revision |
| D9: agent default plus manual model id entry | Approved 2026-12-15, §8 |
| D10: Sandbox skipped | Approved 2026-12-15, recorded in the Story hub |
| D11: proceed to Tasks | Approved 2026-12-15 |
| **PD-1**: what to do about a same-name Skill | **Decided 2026-12-16**: path-qualified reference, no fallback (spec D12). §2.4 |
| P-1, P-2: a working Codex and authorization for paid runs | **Open. Due before G-1.** Not needed for Slices 1 to 3 |

## 15. Product-level observations from the completion design

R3-1 asked that any further ambiguity exposed by the completion/repair distinction be reported. Three were found. **None blocks the plan**, and the plan implements R3-1 as approved in each case.

1. **A customized `CLAUDE.md` blocks completing Claude Code.** A team with their own `CLAUDE.md` and no RDD Skills runs `rdd init --agent claude-code`. `CLAUDE.md` is unrecorded and different, which is a conflict, so none of the Skills is installed either. They have to move their file aside, run the command and move it back. This follows directly from whole-operation conflict protection. A future refinement could treat a differing *template* as theirs and leave it unmanaged, as `rdd update` already does. Not proposed for this Story.
2. **A deliberately removed file is indistinguishable from one never installed.** If a team deleted `rdd-migrate` before adopting, it is unrecorded and absent, so completion brings it back. The manifest has no way to say "not wanted". Introducing one would be a new feature.
3. **A missing or edited recorded file has no Toolkit remedy at the current methodology version.** Completion names it and stops, `rdd validate` reports it, and `rdd update` does nothing while versions are equal. The user restores the file by hand. A `repair` command would be its own Story.
