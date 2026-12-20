# Proposed commit structure

Prepared 2026-12-16 after Reconcile, against the final working tree on top of `b1ee83d`. It replaces the earlier plan, which was prepared before Slice 4. **Nothing has been staged or committed, and committing needs the Product Owner's authorization.**

All 165 changed paths are assigned, each to exactly one commit. No file has to be split.

| # | Suggested message | Files | What is in it | Selected by |
|---|---|---:|---|---|
| 1 | Guard automated tests against reaching an installed agent | 8 | The search-path guard, its stand-ins, its test, and the four Vitest configurations that load it | `tests/support/no-real-agents.mjs`, `tests/support/agent-tripwire/`, `packages/agents/vitest.config.ts`, `packages/agents/test/no-real-agents.test.ts`, and the changed `vitest.config.ts` of `apps/cli`, `apps/studio`, `tools/distribution` |
| 2 | Add OpenAI Codex as a supported agent | 90 | Product code, tests, package contract and statement, user guide, README | Everything else under `apps/`, `packages/`, `tools/`, plus `docs/openai-codex.md` and `README.md` |
| 3 | Specify, plan and prototype Story v3/003: Markdown rendering | 31 | The other Story's documents and Sandbox case, unchanged by this Story | `knowledge/ongoing/v2.1/stories/003-markdown-rendering-and-visual-experience/` |
| 4 | Reconcile Story v3/002: OpenAI Codex integration | 36 | Fundamental, the Story's records, the Issue registry, the version hub, test status and the flaky register | `knowledge/fundamental/`, `knowledge/ongoing/v2.1/stories/002-openai-codex-integration/`, `knowledge/ongoing/v2.1/ISSUES.md`, `knowledge/ongoing/v2.1/v2.1.md`, `tests/status/` |

## Notes

- **Order matters in one place.** `v3.md` links to Story 003, so commit 3 comes before commit 4. Otherwise commits 3 and 4 are independent of 1 and 2.
- **Commit 3 belongs to another session's work.** It is listed so that nothing is left unaccounted for. It can be made now, later or by that session; if it is made later, commit 4 has a link that resolves only once it is.
- **Commits 1 and 2 should not be split further without re-verifying.** The registry, the package inventory and the tests that assert both change together.

## What is verified

- The tree after commit 2 is, outside `knowledge/` and `tests/status/`, exactly the tree on which the last complete `npm test` ran: 5,345 of 5,346 passed, 7 skipped, the one failure a registered flaky timing test that passed on rerun. Build, typecheck and lint passed uncached.
- Commit 1 was run by itself on a clean copy of `b1ee83d` during implementation: the full suite passed except one registered flaky terminal test, which passed on rerun.
- All 165 files were scanned for token-shaped strings and for the Product Owner's email address: none found.
- Staged content should still be inspected before each commit, as `AGENTS.md` requires.
