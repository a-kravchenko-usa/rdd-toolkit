# Issues — v1

Non-blocking Issues and questions for this version, with stable IDs (e.g. `Q-001`). Detailed evidence stays in the originating Story; rows link to it.

| ID | Summary | Status | Evidence |
|---|---|---|---|
| Q-001 | `rdd --version` with an unreadable or invalid CLI `package.json` prints `unexpected internal error` with Node's message, which includes the file's absolute path. FR-009 says internal file paths do not appear in normal output. This happens only with a broken installation, and no acceptance criterion covers it. | Open | [001-cli-foundation reconciliation §5](stories/001-cli-foundation/04-reconcile.md#5-issues-and-release-blockers) |
