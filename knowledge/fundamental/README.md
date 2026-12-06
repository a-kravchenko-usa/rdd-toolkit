# Fundamental Knowledge

Durable, verified description of the **current** state of this repository. Future requirements, proposals and plans do not belong here; they live in planning input or `knowledge/ongoing/`.

Last verified against the repository: 2026-12-05 (initial establishment; testing infrastructure added in Step 04a; CLI foundation reconciled from Story `v1/001-cli-foundation`).

## Index

| Path | Describes |
|------|-----------|
| [`product/cli.md`](product/cli.md) | `rdd` CLI behavior: global options, help, errors and exit codes, working-directory resolution, command registration, boundaries |
| [`technical/workspace-architecture.md`](technical/workspace-architecture.md) | Workspaces, their packages and dependency graph, and what each currently contains |
| [`technical/build-and-tooling.md`](technical/build-and-tooling.md) | Package manager, Turborepo tasks, TypeScript, ESLint and Vite configuration |
| [`testing/test-infrastructure.md`](testing/test-infrastructure.md) | Test runner, existing tests, result reporting, and testing artifacts not yet established |
| [`methodology/installed-methodology.md`](methodology/installed-methodology.md) | Inventory of the installed RDD files and Skills, and referenced artifacts that are absent |

Any file or folder above can be used as a `+tag` (for example `+technical` or `+testing/test-infrastructure.md`).

## Not yet established

These areas have no verified current state, so no knowledge exists for them:

- Product design and domain knowledge beyond the CLI foundation: product identity is defined in `AGENTS.md` §2.
- Product functionality other than the CLI foundation (`product/cli.md`): no project initialization, adoption, validation, methodology distribution or updates, agent integrations or Studio exist.
- Design and domain contracts, and data contracts (no project manifest or persisted data).
- Show-Runner profiles (`show-runners/` does not exist).
- Product Methodology obligations (`PRODUCT_METHODOLOGY.md` is empty). Project invariants live in `AGENTS.md` §6. The CLI foundation exercises local-first operation, version control independence, filesystem truth and shared Core (see `product/cli.md`).
