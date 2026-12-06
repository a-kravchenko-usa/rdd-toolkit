# Build and Tooling

## Runtime and package manager

- Root `engines.node`: `^20.19.0 || >=22.12.0`. `packageManager`: `npm@11.19.1`.
- Dependencies are installed with `npm install`; `package-lock.json` is tracked.
- Installed root dev tooling (resolved versions): `turbo` 2.11.13, `typescript` 6.0.3, `eslint` 10.16.0, `typescript-eslint` 8.74.0, `vitest` 5.1.2, `@types/node` 24.19.4. Sandbox adds `react`/`react-dom` 19.3.1, `vite` 8.4.1 and `@vitejs/plugin-react` 6.3.1.
- TypeScript is held on 6.0.x because the installed `typescript-eslint` supports TypeScript below 6.1.

## Root scripts

`npm run build | lint | typecheck` each run the same-named Turborepo task across all workspaces. `npm test` runs `turbo run build` and then the test reporter, which executes and records every workspace's tests. There is no root command that executes tests without recording, and `turbo.json` defines no `test` task. See [test-infrastructure.md](../testing/test-infrastructure.md).

## Turborepo tasks (`turbo.json`)

| Task | `dependsOn` | Outputs |
|------|-------------|---------|
| `build` | `^build` | `dist/**` |
| `typecheck` | `^build` | none |
| `lint` | none | none |

## Per-workspace scripts

The root `workspaces` list is `apps/*`, `packages/*`, `tests/reporter` and `tools/methodology`.

- Library workspaces (`cli`, `studio`, `core`, `methodology`, `agents`, `schemas`), `tests/reporter` and `tools/methodology` (the latter two additionally build a runnable `dist/cli.js`): `build` = `tsc -p tsconfig.build.json`, `typecheck` = `tsc -p tsconfig.json`, `lint` = `eslint .`, `test` = `vitest run`.
- `sandbox`: `dev` = `vite`, `build` = `vite build`, plus the same `typecheck`, `lint` and `test`.

## TypeScript

- `tsconfig.base.json`: target/lib ES2023, `module`/`moduleResolution` NodeNext, `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `verbatimModuleSyntax`, `isolatedModules`, `types: []`.
- Library workspaces: `tsconfig.json` (noEmit, includes `src` and `test`) and `tsconfig.build.json` (emits declarations to `dist`, includes `src` only, `types: ["node"]`). `tests/reporter`, `tools/methodology`, `apps/cli`, `packages/core`, `packages/methodology` and `packages/schemas` also set `types` to `["node"]` in `tsconfig.json`, because their tests use `node:` modules.
- Sandbox: a single `tsconfig.json` overriding to DOM libs, `ESNext`/`Bundler` resolution, `jsx: react-jsx`, `types: ["vite/client"]`, noEmit.

## Linting

One root flat config (`eslint.config.js`): `@eslint/js` recommended plus `typescript-eslint` recommended. It ignores `dist`, `node_modules` and `.turbo`. No type-aware rules, React rules or formatter are configured.

## Ignored files (`.gitignore`)

`node_modules/`, `dist/`, `.turbo/`, `*.tsbuildinfo`, `coverage/`, `*.tgz`, `.env`, `.env.*`, `.DS_Store`, `*.log`, `.claude/settings.local.json`.

## Line-ending protection (`.gitattributes`)

`packages/methodology/resources/**`, `packages/methodology/manifest.json` and `packages/methodology/version-ledger.json` are marked `-text`, so Git never converts their line endings (the distributed methodology must stay byte-exact; see [distributed-methodology.md](../methodology/distributed-methodology.md)).

## Verified behavior

On 2026-12-06 from the repository root, `npm run build`, `lint`, `typecheck` and `npm test` completed successfully. `npm test` executed 887 tests (all passed) and recorded them in `tests/status/TEST-STATUS.md`. A full `npm test` takes about 170 s locally (one measurement, build cached): the process-level tests of `rdd init` (interruption at several points, 30 two-process pairs, pseudo-terminal, installed package) account for most of it.

## Not present

No packaging or `npm pack` configuration (the installation tests pack workspaces with default settings, see test-infrastructure.md), no distribution allow-lists beyond each workspace's `files` (`["dist"]`, plus `bin` for `apps/cli`, and `resources` and `manifest.json` for `packages/methodology`), no CI configuration, no pre-commit hooks, no formatter. The only `bin` mapping is `rdd` in `apps/cli` (see workspace-architecture.md).
