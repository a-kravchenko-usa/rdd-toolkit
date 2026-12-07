# Fundamental Knowledge

Durable, verified description of the **current** state of this repository. Future requirements, proposals and plans do not belong here; they live in planning input or `knowledge/ongoing/`.

Last verified against the repository: 2026-12-06 (initial establishment; testing infrastructure added in Step 04a; CLI foundation reconciled from Story `v1/001-cli-foundation`; methodology distribution reconciled from Story `v1/002-methodology-distribution`; project initialization reconciled from Story `v1/003-project-initialization`; methodology `2.0.0` distributed with the `rdd-` Skill namespace and the Bug Fix Lifecycle; agent integrations reconciled from Story `v1/004-agent-integrations`; existing project adoption reconciled from Story `v1/005-existing-project-adoption`; project validation reconciled from Story `v1/006-project-validation`).

## Index

| Path | Describes |
|------|-----------|
| [`product/cli.md`](product/cli.md) | `rdd` CLI behavior: the five commands, global options, help, errors and exit codes, working-directory resolution, command registration, interruption handling, boundaries |
| [`product/project-initialization.md`](product/project-initialization.md) | `rdd init`: what it installs, conflict and refusal rules, preview, output, the commit point, the failure and concurrency model, the project manifest (format version 1), integrations and `--agent`, limitations |
| [`product/project-adoption.md`](product/project-adoption.md) | `rdd adopt`: report by default and `--confirm`, what is inspected and the filesystem operations permitted, file classification, recognition and blocking findings, the manifest it writes and what that manifest means (partial coverage), what it never does, repetition, Claude Code, output and exit codes, boundaries and how they are evidenced, limitations |
| [`product/project-validation.md`](product/project-validation.md) | `rdd validate`: what it checks (structure only) and never does, the not-initialized and unusable-manifest cases, the findings and notices with their stable codes, recorded and expected resources, the readability probe, the manifest trust boundary, the Knowledge layout rule set for methodology `2.0.0`, temporary-file names, output and exit codes, boundaries and how they are evidenced, limitations |
| [`product/agent-integrations.md`](product/agent-integrations.md) | The Agent Adapter Contract (with its optional unmanaged-file note) and registry (Claude Code only), `rdd init --agent`, `rdd agents` (detection), `rdd agent` (start, prompts, signals and lifecycle), the trust boundary, and what was verified against the real Claude Code, with its environment-dependent limitation |
| [`technical/workspace-architecture.md`](technical/workspace-architecture.md) | Workspaces, their packages and dependency graph, and what each currently contains |
| [`technical/project-initialization.md`](technical/project-initialization.md) | How `rdd init` and `rdd adopt` are built: the schemas and Core modules (the shared bundled-read, apply and examination modules, integration sources, the manifest reading and the adoption modules), the filesystem port and its guard rules, the CLI wiring and the test seams |
| [`technical/project-validation.md`](technical/project-validation.md) | How `rdd validate` is built: the Core modules, the structural rule format, its runtime validation and development-time fingerprint, version selection, the port's read-path contract and `digest`, the guards and the test seams |
| [`technical/build-and-tooling.md`](technical/build-and-tooling.md) | Package manager, Turborepo tasks, TypeScript, ESLint and Vite configuration |
| [`testing/test-infrastructure.md`](testing/test-infrastructure.md) | Test runner, existing tests (including mock agents, the pseudo-terminal runner and the access trace), the adoption and validation suites, flaky tests, result reporting, and testing artifacts not yet established |
| [`methodology/installed-methodology.md`](methodology/installed-methodology.md) | Inventory of the installed RDD files and Skills (the development copy), and referenced artifacts that are absent |
| [`methodology/distributed-methodology.md`](methodology/distributed-methodology.md) | The methodology distributed in `packages/methodology`: resources and version, storage, manifest and version ledger, the structural rule sets (data, separate from the resources), Core access, development commands, gates |

Any file or folder above can be used as a `+tag` (for example `+technical` or `+testing/test-infrastructure.md`).

## Not yet established

These areas have no verified current state, so no knowledge exists for them:

- Product design and domain knowledge beyond the CLI and project initialization: product identity is defined in `AGENTS.md` §2.
- Product functionality other than the CLI (`product/cli.md`), project initialization (`product/project-initialization.md`), project adoption (`product/project-adoption.md`), project validation (`product/project-validation.md`), the agent integrations (`product/agent-integrations.md`) and the distributed methodology (`methodology/distributed-methodology.md`): no repair of a project, methodology updates in user projects, migration of a project on an earlier methodology, adding an integration to an initialized project, support for any agent other than Claude Code, or Studio exist.
- Design and domain contracts, and data contracts other than the project manifest (`product/project-initialization.md`): there is no other persisted data.
- Show-Runner profiles (`show-runners/` does not exist).
- Product Methodology obligations (`PRODUCT_METHODOLOGY.md` holds only its heading). Project invariants live in `AGENTS.md` §6. The CLI, project initialization, project adoption, project validation and the agent integrations exercise local-first operation, version control independence, filesystem truth, knowledge integrity and shared Core (see `product/cli.md`, `product/project-initialization.md`, `product/project-adoption.md`, `product/project-validation.md` and `product/agent-integrations.md`).
