# Historical test projects

Byte-exact captures of projects that the **unchanged** Toolkit build initialized with methodology `2.0.0` (Story `v1/009-existing-project-migration`, slice 1, decision C-03). They are the one source of "an earlier project" for the update scenarios and the installed-package matrix, so no test reshapes a `2.1.0` project to stand in for one.

| Directory | What it is |
|---|---|
| `methodology-2.0.0-claude-code-project/` | `rdd init --agent claude-code`: four governing and template documents, twelve Skills, the 11-byte previous `CLAUDE.md` pointer and the manifest |
| `methodology-2.0.0-project/` | `rdd init` without an integration: the four documents and the manifest |

**Capture.** On the unchanged tree (commit `4142127`, Ring 0 green), `node apps/cli/bin/rdd.js init --agent claude-code` and `node apps/cli/bin/rdd.js init` ran in empty temporary directories; the resulting files were copied unchanged. The manifest holds no date or machine data, so a project initialized by that build is reproducible.

**Inert storage.** Each file is stored as `<path>.resource`, with a leading dot of a path segment written as `_`, so that no agent working in this repository discovers a `CLAUDE.md`, a Skill or a `.claude` folder here. `fixture.json` lists the directories (empty ones included) and the files of the project. `.gitattributes` marks this tree `-text` so that Git never converts a byte.

**Authentication.** Every use authenticates the project first (`apps/cli/test/historical-fixture.ts`): the manifest records `2.0.0`, toolkit version `0.0.0` and the expected integrations; every recorded file matches its size and SHA-256 and no unrecorded file exists; for the project with the integration, the resource-set identity recomputed from the methodology files equals the one the distributed version ledger records for `2.0.0` (`95b0d729…2d46`) and `CLAUDE.md` is the 11 bytes `@AGENTS.md` and a line feed.

These files are test data. They are not part of the distributed package (the allowlist does not include `tests`).
