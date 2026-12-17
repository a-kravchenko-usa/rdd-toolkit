# 002-openai-codex-integration — Reconciliation

Reconciled on 2026-12-16, on the Product Owner's authorization of that day, against the approved [specification](./01-spec.md) (Revision 4 with decisions D12 to D16), [plan](./02-plan.md) (Revision 2) and [tasks](./03-tasks.md). Evidence is in the [implementation log](./03-implementation-log.md), the [first G-3 report](./04-g3-acceptance-report.md) and the [consolidated G-3 report](./04-g3-final-acceptance-report.md).

## Outcome

OpenAI Codex is the Toolkit's second supported agent, beside Claude Code, in the CLI, in Studio and in the package, with methodology `2.2.0` unchanged. All 23 functional requirements are delivered, all 39 acceptance criteria are met and all 6 planned scenarios pass.

The real-agent results were obtained in projects prepared with what methodology `2.2.0` assumes (Git, a recording test command, a typecheck, a described project). In projects straight from `rdd init`, Codex stopped before writing code. That condition is part of the result and is carried into Fundamental, the user guide and the package statement; the underlying findings stay open as [Q-028](../../ISSUES.md) and [Q-029](../../ISSUES.md).

## Requirement audit

| Requirement | Outcome | Slice | Evidence |
|---|---|---|---|
| FR-001 Registration | Implemented | 1 | `packages/agents/src/registry.ts`; `contract-conformance.test.ts` |
| FR-002 Installed files | Implemented | 1 | `packages/agents/src/codex.ts`; `codex.test.ts`, `codex-scenarios.test.ts`, `installed-codex.test.ts` |
| FR-003 Governing documents | Implemented | 1, 7 | `AGENTS.md` observed reaching real Codex sessions (both G-3 reports) |
| FR-004 New project | Implemented | 1 | `codex-scenarios.test.ts`, `installed-codex.test.ts` |
| FR-005 Add or complete | Implemented | 2 | `packages/core/src/initialization/completion.ts`; `initialization-completion.test.ts`, `completion-scenarios.test.ts` |
| FR-006 Refusals, boundary with repair | Implemented | 2 | The same suites |
| FR-007 Adoption | Implemented | 1, 2 | `adopt*.test.ts` |
| FR-008 Update | Implemented | 3 | `packages/core/src/update/admission.ts`; `update-admission-skills.test.ts`, `codex-update-scenarios.test.ts` |
| FR-009 Validation | Implemented | 1, 3 | `codex-scenarios.test.ts`, `installed-codex.test.ts` |
| FR-010 Detection | Implemented | 1 | `agents-command.test.ts`, `detection.test.ts` |
| FR-011 Start | Implemented | 1, 5 | `codex.test.ts`, `codex-scenarios.test.ts`; `--no-daemon` under D15 |
| FR-012 Skills are usable | Implemented | 4, 7 | Path-qualified reference under D12, mention warning under D13; real Codex in G-3 R1, R3, R4 |
| FR-013 Agents offered | Implemented | 4 | `apps/studio/test/commands-agents.test.ts` |
| FR-014 Agent choice | Implemented | 4 | The same suite; `test/page/commands/agents.test.tsx` |
| FR-015 Availability in Studio | Implemented | 4 | `commands-availability.test.ts`, `commands-agents.test.ts` |
| FR-016 Command execution | Implemented | 4 | `commands-agents.test.ts`; real dispatch in G-3 R3 and R4 |
| FR-017 Model, effort, instructions | Implemented | 5 | `codex.test.ts`, `commands-agents.test.ts`; real Codex in G-3 R3 |
| FR-018 Changing model or effort | Implemented | 5 | `/model` with a verified hint; experiment A-II on Codex 0.178.0 |
| FR-019 New and continued sessions | Implemented | 4, 5 | No Studio-managed continuation, as approved in D3; `commands-agents.test.ts` |
| FR-020 Declared capabilities | Implemented | 4, 5 | `commands-agents.test.ts`, `agents.test.tsx` |
| FR-021 Package and statements | Implemented | 6, 7 | `docs/openai-codex.md`, `PLATFORMS.md`; `codex-statement.test.ts`, `installed-codex.test.ts` |
| FR-022 Story lifecycle with Codex | Implemented | 7 | G-3 repeat R1. One recorded non-conformance in test reporting that invalidates no criterion: [Q-031](../../ISSUES.md) |
| FR-023 Cross-agent handoff | Implemented | 7 | G-3 repeat R2 |

## Non-functional requirements and business rules

| Requirement | Outcome |
|---|---|
| NFR-001 Permissions and credentials | Holds. The arguments are those of the adapter: `--no-daemon` (D15), the closed effort override (D2), a typed model id, `--` and the prompt. Personal Codex configuration was byte-identical across the real-agent runs |
| NFR-002 Project isolation, NFR-003 Version control independence, NFR-004 Local-first | Hold. Existing guards pass unchanged; nothing added detects Git or makes a network request |
| NFR-005 Extensibility | Holds. Agent-specific facts are adapter declarations; Core, CLI and Studio key no behavior on an agent id |
| NFR-006 Claude Code unchanged | Holds for installed bytes, manifests, argument lists and prompts, by 14 comparisons with a baseline recorded before the change (`claude-code-baseline.test.ts`). Studio's internal protocol gained an `agent` field; the letter for a Claude Code-only project is unchanged |
| NFR-007 Evidence, NFR-008 Bounded real-agent verification | Hold. Real-agent claims rest on recorded real runs, each authorized with a session count and a cost estimate; G-3 used 10 sessions, an estimated $7.95 of a $25 ceiling |
| BR-01 to BR-06 | Hold. In particular BR-04: the methodology resources are unmodified, and each case in which `2.2.0` stopped a stage was reported before any change was proposed; none was made |

## Acceptance criteria

All 39 are **met**. The criterion-by-criterion table, with the evidence for each, is in the [consolidated G-3 report](./04-g3-final-acceptance-report.md#acceptance-criteria-all-39), and the assessment requested by the Product Owner before Reconcile is in its [acceptance clarification](./04-g3-final-acceptance-report.md#acceptance-clarification-test-runs-outside-the-reporting-mechanism).

## Scenarios

| Scenario | Outcome | Test |
|---|---|---|
| SC-001 First Codex project, from init to a sent command | Implemented | `apps/studio/test/commands-agents.test.ts` |
| SC-002 Two agents in one project | Implemented | `apps/studio/test/commands-agents.test.ts` |
| SC-003 Completing an integration without repairing it | Implemented | `apps/cli/test/completion-scenarios.test.ts` |
| SC-004 One update for both integrations | Implemented | `apps/cli/test/codex-update-scenarios.test.ts` |
| SC-005 Interrupted completion and a competing update | Implemented | `apps/cli/test/completion-scenarios.test.ts` |
| SC-006 Refusals start nothing and change nothing | Implemented | `apps/studio/test/commands-agents.test.ts` |

## Approved deviations and dispositions

| What | Disposition |
|---|---|
| Slice 7.2 specified the full lifecycle in a folder without Git | **Changed.** Attempted first as written and stopped on Q-028 and Q-029. The Product Owner approved the repeat in prepared Git projects. What AC-039 requires without Git was met by the first runs |
| The reminder shown before sending to Codex was drafted naming `AGENTS.md` | **Changed.** Shipped as "this project's agent instructions", because an existing guard forbids naming that file in shipped source. Reported during implementation and part of the slices the Product Owner accepted |
| Slice 7.5 included signing out the test logins and deleting the test folders | **Deferred by the Product Owner** (2026-12-16). Evidence is preserved; [cleanup proposal](./04-evidence-preservation.md) awaits separate approval |
| Ending a command that an agent had already launched | **Deferred by the Product Owner** (D16), out of this Story: [Q-027](../../ISSUES.md) |
| Codex ran `node --test` once outside the recording test command in each completed Implement | **Recorded non-conformance** with `TEST_METHODOLOGY.md` section 8.1; invalidates no criterion; not waived: [Q-031](../../ISSUES.md) |

## Verification, review and obligations

- Last complete `npm test` of the implementation, on the working tree at `dirty:dcbf142b6dee`, after the last change to code, tests, the user guide and the package statement: 5,346 executed, 5,345 passed, 1 failed, 7 skipped. The failure is a timing test of Studio's browser opener, which this Story does not touch; its file passed 52 of 52 on an unchanged rerun and it is in `tests/status/FLAKY.md`. Build, typecheck and lint passed uncached.
- Reconciliation changed Knowledge documents only: no source file, test, user guide or package file. It ran no new test.
- Show-Runner review: not applicable, no profiles are configured. Product Methodology obligations: none, `PRODUCT_METHODOLOGY.md` defines none.

## Fundamental updates

| File | Why |
|---|---|
| `product/agent-integrations.md` | Two supported agents; what each adapter declares; the Codex integration, its session lifecycle and trust behavior; real-agent results with their conditions; what is not verified |
| `product/project-initialization.md` | Adding or completing an integration in an initialized project, replacing the statement that this was not provided |
| `product/project-adoption.md` | `--agent codex`; the changed refusal message |
| `product/methodology-updates.md` | Admission of a bundled Skill at an adapter's declared location; both integrations in one plan |
| `product/cli.md` | `init --agent` in an initialized project |
| `product/studio.md` | Agent choice, per-agent availability and capabilities, the Change control per agent, verification and limits |
| `product/distribution.md` | Both adapters in the package; 209 entries; supported agents |
| `technical/project-initialization.md` | Where the completion operation is built and what it shares |
| `technical/methodology-updates.md` | `skillsRoot`, the relocated-Skill admission rule, the shared manifest replacement |
| `technical/studio.md` | The `agent` field in the command protocol and in session details |
| `technical/distribution.md` | Inventory, exclusions, disclosure and installed tests since this Story |
| `technical/workspace-architecture.md` | The registry and adapters in `packages/agents` |
| `methodology/distributed-methodology.md` | The second install location of the same Skill bytes |
| `testing/test-infrastructure.md` | The guard against reaching an installed agent; the Claude Code baseline; Codex suites |
| `README.md` | Index entry, reconciliation record, and the list of what is not established |

## Version trackers

| ID | State after this Story |
|---|---|
| [Q-006](../../ISSUES.md) Adding an integration to an initialized project | **Resolved** by FR-005 and FR-006 (AC-004 to AC-006, AC-034 to AC-036) |
| [Q-027](../../ISSUES.md) A launched command survives closing its terminal | Open. Studio work for all agents, and cross-platform research |
| [Q-028](../../ISSUES.md) A fresh project cannot complete Implement as `2.2.0` is written | Open. Methodology-level |
| [Q-029](../../ISSUES.md) Two `2.2.0` rules assume Git | Open. Methodology-level |
| [Q-030](../../ISSUES.md) `rdd validate` fails on a clone of a fresh project | Open. Toolkit, unrelated to Codex |
| [Q-031](../../ISSUES.md) Test runs outside the reporting mechanism go unrecorded | Open. Methodology-level, related to Q-028 |
| [Q-003](../../ISSUES.md) Claude Code instruction loading varies by environment | Open, unaffected |

No Release Blocker was designated, withdrawn or settled by this Story. Open for v3: [RB-003, RB-004 and RB-005](../../RELEASE-BLOCKERS.md), all carried from v2.

## Limitations

- Real-agent verification is one run per scenario, on one very small Story, with Codex 0.178.0 and Claude Code 2.1.350, on macOS 27.2.
- The path-qualified Skill reference is undocumented by OpenAI, and `--no-daemon` behavior was verified on one version: both must be rechecked before a newer Codex is stated as supported.
- From Studio only `/rdd-plan` was sent to a real Codex. `rdd-migrate` was not run on Codex.
- All verification is local. No release candidate was finalized or verified from this state, and closing this Story does not establish release readiness.
