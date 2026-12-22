# Contributing to RDD Toolkit

Thank you for helping improve RDD Toolkit. Bug reports, ideas, documentation fixes and code are all welcome.

The maintainer, [Artem Kravchenko](https://www.linkedin.com/in/artem-kravchenko-aa2686288), reviews every contribution and has the final say on what is merged into `main`. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Before you start

- **Report a bug:** [open an issue](../../issues/new/choose) with the steps to reproduce it, what you expected and what happened. Include your operating system, your Node.js version and the output of `rdd --version`.
- **Fix something small,** such as a typo or a clear defect: open a pull request directly.
- **Add or change behavior:** open an issue first and agree on the approach with the maintainer. This includes any change to the methodology.
- **Report a security vulnerability:** do not open a public issue. Follow [SECURITY.md](SECURITY.md).

## Set up the project

You need Git, npm 11 and Node.js `^20.19.0 || >=22.12.0`.

Fork the repository, clone your fork, and run in its root folder:

```bash
npm install
npm run build
```

`npm install` also adds a Git `pre-push` hook to your clone. See [Before you push](#before-you-push).

## Repository layout

The repository is an npm workspaces monorepo. Tasks run through [Turborepo](https://turborepo.dev).

| Path | Contents |
|---|---|
| `apps/cli` | The `rdd` command-line interface |
| `apps/studio` | Studio, the local browser app |
| `apps/sandbox` | Visual experiments with mock data. Never distributed |
| `packages/core` | Logic shared by the CLI and Studio |
| `packages/methodology` | The bundled methodology |
| `packages/agents` | AI agent integrations |
| `packages/schemas` | Shared schemas |
| `packages/presentation` | Studio's visual world and document preview, shared with the website |
| `public-documentation` | Source of the public Documentation, and its validator |
| `presentation-releases` | Versioned releases of the Documentation and presentation package for the website |
| `docs` | Repository guides, and the images used in the README |
| `knowledge` | This project's own RDD knowledge |
| `tests` | Test infrastructure, recorded results and browser tests |
| `tools` | Development tools for packaging, methodology checks, migration fixtures and presentation releases |

## Development commands

| Command | What it does |
|---|---|
| `npm run build` | Build every workspace |
| `npm run typecheck` | Check types |
| `npm run lint` | Run the linter |
| `npm run prepush` | Quick check: types, lint and a fast subset of the unit tests |
| `npm test` | Build, then run every test and record the results |

To run a task for one workspace:

```bash
npx turbo run build --filter=@rdd-toolkit/core
```

### Run the tests

The complete test run takes more than 20 minutes, so run the tests for the part you changed:

```bash
npm test -- --workspace packages/core
npm test -- --workspace packages/core -- -t "part of a test name"
```

A filter that matches no test still passes, so check the number of recorded tests in the output.

Test new or changed behavior for both what it accepts and what it refuses. `npm test` records its results in `tests/status/TEST-STATUS.md`. Never edit that file by hand. [tests/README.md](tests/README.md) describes the test infrastructure in full.

### Before you push

The `pre-push` hook runs `npm run prepush`, which takes about 20 seconds, and stops the push if it fails. It does not replace the tests for your change.

- To install the hook separately, run `npm run hooks:install`.
- To skip it knowingly for one push, use `git push --no-verify`.

### Build and try the package

Build the package that users install, and install it from the file:

```bash
mkdir -p ../rdd-package
npm run distribution:pack -- --out ../rdd-package
npm install --global ../rdd-package/rdd-toolkit-*.tgz
```

The output folder must already exist, and an existing package file is never overwritten. To keep the build apart from your global packages, add `--prefix <folder>` to the last command and run `<folder>/bin/rdd`.

### Visual experiments

`apps/sandbox` is a place to try visual ideas for Studio with mock data:

```bash
npm run dev -w @rdd-toolkit/sandbox
```

Open the address it prints, usually <http://127.0.0.1:5173/>. [apps/sandbox/README.md](apps/sandbox/README.md) explains how to add an experiment.

## Project rules

RDD Toolkit is developed with RDD. These documents apply to every change, whether you write it yourself or with an AI agent:

- [AGENTS.md](AGENTS.md): the project's purpose, boundaries and rules that must always hold
- [DEVELOPMENT_METHODOLOGY.md](DEVELOPMENT_METHODOLOGY.md): how features and fixes are developed
- [TEST_METHODOLOGY.md](TEST_METHODOLOGY.md): what to test and when
- [PRODUCT_METHODOLOGY.md](PRODUCT_METHODOLOGY.md): additional rules for this project

A few points matter most for contributors:

- **Stories and issue numbers:** the maintainer assigns the identifiers used in `knowledge/`. Do not create your own.
- **Documentation:** if your change affects something users see, update the pages in `public-documentation/`. Its [README](public-documentation/README.md) explains how.
- **Released files:** do not change the archives in `presentation-releases/`.
- **Test data:** use invented data, never real project or personal data.

## Pull requests

1. Create a branch in your fork.
2. Keep the pull request to one topic.
3. Run the tests for your change.
4. Explain what changed and why, link the related issue, and list the tests you ran with their results.
5. Say so if something is incomplete or untested.

A workflow checks the build, types, lint and a fast subset of the unit tests on every pull request. It does not replace the tests for your change.

By contributing, you agree that your contribution is licensed under the project's [MIT license](LICENSE).
