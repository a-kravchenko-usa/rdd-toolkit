# 001-cli-foundation — Implementation Log

Execution record for `/implement` (full mode). Evidence comes from `npm test` runs recorded in `tests/status/TEST-STATUS.md`. Failed-attempt counts persist here and are not reset by a new session (`TEST_METHODOLOGY.md` §4).

## Circuit-breaker ledger

| Slice | Check | Attempt | Outcome |
|---|---|---|---|
| 2 | `npm test -- --workspace apps/cli` | 1 | Failed: 2 of 84 (`run.test.ts`: lone dash `-`; repeated `--cwd` hint). Classified: real bug in `parse.ts` (lone dash accepted as a positional, inconsistent with the plan's dash rule) and a wrong expectation in my test (hint must name the known command, plan §1.5). Fixed both. |
| 2 | `npm test -- --workspace apps/cli -- test/run.test.ts` (rerun of the failing file) | 2 | Passed (49/49) |
| 2 | `npm test -- --workspace apps/cli` (full reverification after the fix) | n/a | Passed (84/84) |
| 3 | `npm test -- --workspace apps/cli` | 1 | Passed (121/121) |
| 4 | full `npm test` (Story-level gate) | 1 | Passed (189/189) |
| 1 | `npm test` Core and dependents | 1 | Passed (30 executed, 0 failed) |

## Checkpoints

- 2026-12-05: Implement started. Entry gate verified: spec, plan and tasks approved by the Product Owner; Sandbox `Skipped`; no Show-Runner profiles, product obligations or registry entries apply. Baseline: working tree contained only Story artifacts; no checkbox ticked.

### Slice 1: Core primitives (completed 2026-12-05)

- Code: `packages/core/src/failure.ts`, `working-directory.ts`, `index.ts` exports; `types: ["node"]` added to the Core and CLI `tsconfig.json` (needed to typecheck tests that use `node:` modules).
- Tests added: `packages/core/test/failure.test.ts` (2), `working-directory.test.ts` (19), `boundary.test.ts` (5).
- Verification (recorded by `npm test`): `npm run typecheck` (12 tasks) and `npm run lint` (8 tasks) passed; `npm test -- --workspace packages/core --workspace packages/agents --workspace apps/cli --workspace apps/studio`: 30 executed, 30 passed, on the first attempt.
- Diagnostic, not evidence: a temporary violating file in `packages/core/src` was used to confirm the boundary guard fails (2 checks failed as intended); the file was removed and the run was not recorded.
- Show-Runners: none configured (as approved in `03-tasks.md`).
- Issues: none registered.

### Slice 2: CLI engine (completed 2026-12-05)

- Code: `apps/cli/src/command.ts`, `parse.ts`, `outcome.ts`, `help.ts`, `run.ts`; `index.ts` exports.
- Implementation notes (within the approved plan): `node:util` `parseArgs` is used as a tokenizer only (`strict: false`, `tokens: true`) because its own handling would accept `-x` as the value of `--cwd`; the plan's dash rule and all messages are applied by the CLI's own validation. The registry also requires option names to be lowercase kebab-case, which the plan's list did not state but the parser needs.
- Tests added: `registry.test.ts` (24), `help.test.ts` (10), `run.test.ts` (49), plus `test/helpers.ts`.
- Verification (recorded by `npm test`): typecheck (12 tasks), lint (8 tasks), `npm test -- --workspace apps/cli`: 84 executed, 84 passed after one failed attempt (see ledger; the failed attempt is retained in `tests/status/TEST-STATUS.md` under Failed attempts).
- Show-Runners: none configured (as approved).
- Issues: none registered.

### Slice 3: Runnable `rdd` executable (completed 2026-12-05)

- Code: `apps/cli/src/version.ts`, `main.ts`, `commands/index.ts` (empty `builtInCommands`), `index.ts` exports `runMain`; tracked `bin/rdd.js` (mode 755); `package.json` gains `bin: { rdd: "./bin/rdd.js" }` and `files: ["dist", "bin"]`; `package-lock.json` records the bin; `node_modules/.bin/rdd` is linked (it appeared after a second `npm install`; the first install did not create it).
- Test-only fixture: `apps/cli/test/fixtures/test-cli.mjs` (not shipped; `files` excludes it).
- Tests added: `version.test.ts` (9), `boundary.test.ts` (7), `process.test.ts` (20), `side-effects.test.ts` (1), plus `test/process-helpers.ts`.
- Verification (recorded by `npm test`): `npm run build` (8 tasks), `typecheck` (12), `lint` (8) passed; `npm test -- --workspace apps/cli`: 121 executed, 121 passed, first attempt. `bin/rdd.js` mode is 755; `npm ls --workspaces` reports no problems.
- Diagnostics, not evidence: manual runs of the fixture confirming the deleted-working-directory message and that the side-effect snapshot detects created directories and files.
- Show-Runners: none configured (as approved).
- Issues: none registered.

### Slice 4: Local installation verification and Story-level gate (completed 2026-12-05)

- 4.1 Feasibility checkpoint: a manual spike (diagnostic, not recorded) packed the five chain workspaces and installed the tarballs with `npm install --prefix <tmp> --offline` using an isolated HOME and cache. It succeeded with no registry access; npm satisfied the `"*"` workspace ranges from the supplied tarballs, linked `rdd`, and the installed executable ran. The plan did not need revision.
- Tests added: `apps/cli/test/install.test.ts` (6): `rdd` resolves on `PATH`; `--help` (0); `--version` (0, equals the package version); `nope` (2); working-directory failure through the installed package's public interface with a test-only probe (exit 1, exact stderr); cleanup and unchanged global npm prefix names. The test scrubs inherited `npm_*` variables and isolates HOME, cache and npm configs.
- Verification (recorded by `npm test`): `npm run build` (8 tasks), `lint` (8), `typecheck` (12) passed; full unfiltered `npm test`: 189 executed, 189 passed, first attempt; `tests/status/TEST-STATUS.md` holds 189 result rows (all `passed`) and the 2 retained failed attempts from Slice 2. The installation test took about 1.4 s; the full `npm test` took about 12 s (plan §8 estimated 10 to 30 s for the installation test alone).
- Show-Runners: none configured (as approved).

## Story-level evidence by acceptance criterion

| AC | Evidence |
|---|---|
| AC-001 | `install.test.ts` (PATH, version), `process.test.ts` (direct exec, symlink in a directory with spaces) |
| AC-002 | `help.test.ts`, `run.test.ts`, `process.test.ts` (help, `-h`, bare identical; stdout only) |
| AC-003 | `help.test.ts` (command help, handler not run; unknown command with `--help` exits 2) |
| AC-004 | `version.test.ts`, `process.test.ts` (output equals `package.json` version), `install.test.ts` |
| AC-005 | `run.test.ts`, `process.test.ts` (precedence; `--version` and `--help` despite a bad `--cwd` or option) |
| AC-006 | `registry.test.ts` (valid, invalid, duplicate, reserved, collisions, order independence), `help.test.ts` |
| AC-007 | `run.test.ts` (handler context, sync and async, each category, uncategorized and non-`Error` throws) |
| AC-008 | `run.test.ts` (20 usage-error cases; exit 2, empty stdout, hint, handler not invoked) |
| AC-009 | `run.test.ts`, `process.test.ts` (fixture failures; SIGINT 130), no stack-trace lines |
| AC-010 | `process.test.ts` (separation, no ANSI, pipe vs file identical, early reader close after help and after 1 MB), `boundary.test.ts` |
| AC-011 | `working-directory.test.ts` (all rule cases), `run.test.ts`, `process.test.ts` (deleted cwd) |
| AC-012 | Core and CLI `boundary.test.ts`, `run.test.ts` (Core failure surfaces with the right exit code), `install.test.ts` (exact message) |
| AC-013 | Core and CLI `boundary.test.ts`, `side-effects.test.ts` |
| AC-014 | `install.test.ts` |
| AC-015 | Full `npm test` recorded in `tests/status/TEST-STATUS.md`; build, lint, typecheck pass |
| AC-016 | `process.test.ts` and `help.test.ts` (no commands listed), CLI `boundary.test.ts` (`builtInCommands` empty, no `.rdd`), `side-effects.test.ts` |

## Deviations and notes (all within the approved plan)

- `node:util` `parseArgs` is used as a tokenizer only. Its own handling accepts `-x` as the value of `--cwd`, which the plan's dash rule forbids, so the CLI applies the plan's rules and messages itself. A lone `-` is treated as an unknown option, consistent with that rule.
- The registry additionally requires option names to be lowercase kebab-case (the parser needs this); the plan's rejection list did not state it.
- `bin/rdd.js` uses top-level `await runMain()` instead of calling it without `await`; behavior is identical.
- `node_modules/.bin/rdd` appeared only after a second `npm install` (the first one, run right after adding the bin mapping, did not link it).
- `types: ["node"]` was added to the Core and CLI `tsconfig.json` so tests using `node:` modules typecheck.
- No Issues or Release Blockers were registered. No Fundamental file was changed (consolidation is for `/reconcile`).
