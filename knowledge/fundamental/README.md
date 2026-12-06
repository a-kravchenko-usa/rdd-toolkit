# Fundamental Knowledge

Durable, verified description of the **current** state of this repository. Future requirements, proposals and plans do not belong here; they live in planning input or `knowledge/ongoing/`.

Last verified against the repository: 2026-12-06 (initial establishment; testing infrastructure added in Step 04a; CLI foundation reconciled from Story `v1/001-cli-foundation`; methodology distribution reconciled from Story `v1/002-methodology-distribution`; project initialization reconciled from Story `v1/003-project-initialization`; methodology `2.0.0` distributed with the `rdd-` Skill namespace and the Bug Fix Lifecycle; agent integrations reconciled from Story `v1/004-agent-integrations`).

## Index

| Path | Describes |
|------|-----------|
| [`product/cli.md`](product/cli.md) | `rdd` CLI behavior: global options, help, errors and exit codes, working-directory resolution, command registration, interruption handling, boundaries |
| [`product/project-initialization.md`](product/project-initialization.md) | `rdd init`: what it installs, conflict and refusal rules, preview, output, the commit point, the failure and concurrency model, the project manifest (format version 1), integrations and `--agent`, limitations |
| [`product/agent-integrations.md`](product/agent-integrations.md) | The Agent Adapter Contract and registry (Claude Code only), `rdd init --agent`, `rdd agents` (detection), `rdd agent` (start, prompts, signals and lifecycle), the trust boundary, and what was verified against the real Claude Code, with its environment-dependent limitation |
| [`technical/workspace-architecture.md`](technical/workspace-architecture.md) | Workspaces, their packages and dependency graph, and what each currently contains |
| [`technical/project-initialization.md`](technical/project-initialization.md) | How `rdd init` is built: the schemas and Core modules (including integration sources and the manifest reading), the filesystem port and its guard rules, the CLI wiring and the test seams |
| [`technical/build-and-tooling.md`](technical/build-and-tooling.md) | Package manager, Turborepo tasks, TypeScript, ESLint and Vite configuration |
| [`testing/test-infrastructure.md`](testing/test-infrastructure.md) | Test runner, existing tests (including mock agents, the pseudo-terminal runner and the access trace), result reporting, and testing artifacts not yet established |
| [`methodology/installed-methodology.md`](methodology/installed-methodology.md) | Inventory of the installed RDD files and Skills (the development copy), and referenced artifacts that are absent |
| [`methodology/distributed-methodology.md`](methodology/distributed-methodology.md) | The methodology distributed in `packages/methodology`: resources and version, storage, manifest and version ledger, Core access, development commands, gates |

Any file or folder above can be used as a `+tag` (for example `+technical` or `+testing/test-infrastructure.md`).

## Not yet established

These areas have no verified current state, so no knowledge exists for them:

- Product design and domain knowledge beyond the CLI and project initialization: product identity is defined in `AGENTS.md` §2.
- Product functionality other than the CLI (`product/cli.md`), project initialization (`product/project-initialization.md`), the agent integrations (`product/agent-integrations.md`) and the distributed methodology (`methodology/distributed-methodology.md`): no adoption of existing projects (including existing agent folders), validation, methodology updates in user projects, adding an integration to an initialized project, support for any agent other than Claude Code, or Studio exist.
- Design and domain contracts, and data contracts other than the project manifest (`product/project-initialization.md`): there is no other persisted data.
- Show-Runner profiles (`show-runners/` does not exist).
- Product Methodology obligations (`PRODUCT_METHODOLOGY.md` holds only its heading). Project invariants live in `AGENTS.md` §6. The CLI, project initialization and the agent integrations exercise local-first operation, version control independence, filesystem truth, knowledge integrity and shared Core (see `product/cli.md`, `product/project-initialization.md` and `product/agent-integrations.md`).
