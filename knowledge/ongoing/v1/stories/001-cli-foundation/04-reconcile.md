# 001-cli-foundation — Reconciliation

Reconciled 2026-12-05 in default mode.

**Inputs:**
- [`01-spec.md`](./01-spec.md): approved, including the FR-014/AC-014 correction (option B)
- [`02-plan.md`](./02-plan.md): approved
- [`03-tasks.md`](./03-tasks.md): approved, all four parent slices checked
- [`03-implementation-log.md`](./03-implementation-log.md)
- `tests/status/TEST-STATUS.md`
- the working-tree source

**Entry gate:**
- Specify, Plan and Tasks: Completed, with Product Owner approvals recorded in the hub.
- Sandbox: `Skipped` by Product Owner decision.
- Implement: Completed. All 4 parent slices and 15 sub-slices are checked, each with recorded verification.
- Show-Runner reviews: none are required (no profiles are configured).
- Product Methodology obligations: none (the methodology is empty).

The gate is satisfied.

## 1. Verification evidence

**Re-verified during reconciliation on the exact working tree that is being closed:**
- `npm run build`, `npm run lint` and `npm run typecheck` passed.
- A full, unfiltered `npm test` executed 189 tests: 189 passed, 0 failed, recorded at `ce2bf95` / `dirty:5135a90caae2` (about 11 s).
- `tests/status/TEST-STATUS.md` holds 189 result rows, all `passed`. It also keeps the 2 failed attempts from Implement Slice 2 (a real bug and a wrong test expectation, both fixed and reverified, as described in the implementation log's circuit-breaker ledger).

**Earlier evidence from Implement:** a full `npm test` gave 189/189 at `dirty:f5f97d94160e`. Every source and test file predates that run.

**Diagnostics (not test evidence):**
- `node apps/cli/bin/rdd.js --help` printed exactly the help text approved in plan §4.
- `--version` printed `0.0.0`.
- `rdd -` exited 2 with `unknown option "-"`.

**Limitations:**
- This is local verification on macOS with Node 24.22.2 only; the declared engines `^20.19.0 || >=22.12.0` are not verified on 20.x or 22.x.
- It is not release-environment verification, and nothing was published.
- The guard tests check imported modules; they do not search for use of the global `fetch`. AC-013 is worded as "import no network … facilities", so it is met. Code inspection found no network use.

## 2. Requirement audit

All outcomes are **Implemented** unless noted. Test files are in `packages/core/test/` and `apps/cli/test/`.

| ID | Outcome | Evidence | Slice |
|---|---|---|---|
| FR-001 / AC-001 | Implemented | `install.test.ts` (`rdd` on the isolated `PATH`, `--version`), `process.test.ts` (direct execution, symlink in a directory with spaces) | 3, 4 |
| FR-002 / AC-002 | Implemented | `help.test.ts` (golden output), `process.test.ts` (`--help`, `-h` and bare invocation give identical output, stdout only) | 2 |
| FR-003 / AC-003 | Implemented | `help.test.ts` (command help, handler not run; unregistered name exits 2) | 2 |
| FR-004 / AC-004 | Implemented | `version.test.ts` (output changes when only the declared version changes), `process.test.ts` and `install.test.ts` (output equals the package version) | 3 |
| FR-005 / AC-005 | Implemented | `run.test.ts`, `process.test.ts` (precedence; informational options succeed despite an invalid `--cwd` or an unknown option) | 2 |
| FR-006 / AC-006 | Implemented | `registry.test.ts` (24 cases: valid, invalid, duplicate, reserved, collisions, order independence) | 2 |
| FR-007 / AC-007 | Implemented | `run.test.ts` (handler context, sync and async handlers, each category, uncategorized and non-`Error` throws) | 2 |
| FR-008 / AC-008 | Implemented | `run.test.ts` (each usage-error case: exit 2, empty stdout, hint, handler not invoked) | 2 |
| FR-009 / AC-009 | Implemented | `failure.test.ts`, `run.test.ts`, `process.test.ts` (SIGINT gives 130; no stack-trace lines). See Issue Q-001 for an uncovered edge case. | 1, 2, 3 |
| FR-010 / AC-010 | Implemented | `process.test.ts` (stream separation, no ANSI, pipe and file output identical, early reader close after help and after 1 MB), CLI `boundary.test.ts` | 2, 3 |
| FR-011 / AC-011 | Implemented | `working-directory.test.ts` (19 rule cases, including markers, symlinks, `chmod 000` and deleted cwd), `run.test.ts`, `process.test.ts` | 1, 3 |
| FR-012 / AC-012 | Implemented | Core and CLI `boundary.test.ts`, `run.test.ts` (a Core failure gives the correct code), `install.test.ts` (exact Core message through the installed packages) | 1, 2 |
| FR-013 / AC-013 | Implemented | Core and CLI `boundary.test.ts`, `side-effects.test.ts` (temporary cwd and HOME unchanged). See the `fetch` limitation in §1. | 1, 3 |
| FR-014 / AC-014 | Implemented, as corrected before implementation | `install.test.ts` (6 tests: offline install into a temporary prefix; `--help` 0, `--version` 0, `nope` 2 through the installed executable; the probe's working-directory failure gives exit 1 with the exact stderr; cleanup; global npm prefix unchanged) | 4 |
| FR-015 / AC-015 | Implemented | The full recorded `npm test` above; build, lint and typecheck pass; all new tests use temporary directories | 4 |
| FR-016 / AC-016 | Implemented | `help.test.ts` and `process.test.ts` (no commands listed), CLI `boundary.test.ts` (`builtInCommands` empty, no `.rdd`), `side-effects.test.ts` | 2, 3 |
| `SC-*` | None planned | Plan §6.1 classifies the Story as Backend Utility with 0 E2E scenarios | — |

**Non-functional requirements:**
- **Determinism:** golden help output; pipe and file output identical.
- **Security:** no stack traces; values are rendered as data; no telemetry.
- **Accessibility:** no color and no TTY dependence.
- **Maintainability:** adding a command touches only its own definition and `commands/index.ts`.
- **Platform:** macOS only, with the Node limitation noted in §1.

All are met.

**Implementation details within the approved plan.** These are not spec deviations:
- `parseArgs` is used as a tokenizer only; the CLI applies the plan's own rules and messages.
- A lone `-` is an unknown option, consistent with the plan's dash rule.
- Option names must also be lowercase kebab-case.
- `bin/rdd.js` uses top-level `await`.
- `types: ["node"]` was added to the Core and CLI `tsconfig.json` files.

**Constitutional obligations (§6):** confirmed by code inspection and the guard and side-effect tests.
- Local-first
- Version control independence
- Methodology authority: the CLI only hosts commands
- Filesystem truth
- Shared Core
- Sandbox isolation
- Agent independence: not exercised
- Distribution integrity: not affected; it belongs to Story 008

## 3. Reviews and product obligations

- **Show-Runners:** not applicable. `knowledge/fundamental/show-runners/` does not exist, so no review was required or performed.
- **Product Methodology:** empty, so no obligations apply.

## 4. Fundamental knowledge updated

| File | Change |
|---|---|
| `knowledge/fundamental/product/cli.md` (new) | The verified CLI contract: executable, global options and precedence, help layout, error model and exit codes, message catalog, working-directory rule (Core), command registration, boundaries, local installation, known limitations. A new file, because no existing file covered product functionality. |
| `knowledge/fundamental/README.md` | Index entry for `product/cli.md`, verification note, and a narrowed "Not yet established" list (product functionality other than the CLI foundation; data contracts). |
| `knowledge/fundamental/technical/workspace-architecture.md` | `cli` and `core` content, both public interfaces, the `bin` mapping and shim, the unused `agents` dependency, `packageName` still exported. |
| `knowledge/fundamental/technical/build-and-tooling.md` | `types: ["node"]` for `cli` and `core`; verified run updated to 189 tests; "Not present" no longer claims there is no `bin`. |
| `knowledge/fundamental/testing/test-infrastructure.md` | Test inventory (189 tests in 21 files), guard, child-process and installation-test conventions, and the fixture CLI. |

Also corrected: a stale statement in `tests/README.md` ("unit and smoke tests only"). It is not Fundamental, but it is the testing entry point.

Not changed: `methodology/installed-methodology.md` (unaffected), `AGENTS.md` and the Show-Runner standing principles (no constitutional or structural change).

## 5. Issues and release blockers

**New Issue Q-001 (Open, non-blocking).**

The problem: if the CLI's own `package.json` cannot be read, `rdd --version` prints `rdd: error: unexpected internal error: ENOENT: no such file or directory, open '<absolute path>/package.json'`. FR-009 says internal file paths do not appear in normal output.

How it was found: a diagnostic call of `readPackageVersion` on a missing path, passed through the CLI's failure formatting.

Why it doesn't block closure: it happens only with a broken installation, which is not normal output, and no acceptance criterion covers it. AC-009's oracle concerns stack traces and internal source paths. `version.test.ts` asserts only that a failure is raised, not the message.

The Product Owner may decide to:
- fix it in a later Story, for example by mapping version-read failures to a fixed message, or
- accept it as Known Behavior.

**Registries:** `v1` had no prior entries. After reconciliation, Issues has Q-001 (Open) and Release Blockers has none. No version release blockers remain.

**Release readiness:** closing this Story is local verification only. It is not release-environment verification and not release approval.
