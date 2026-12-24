# Public Documentation check in Implement, slice 5, 2026-12-23 (PM-1)

`verify-page <page> --record <this file>#<anchor>` cites the section of each page. The impact check ran after the commit of the Story's changes and named five pages; `studio/visual-world` was edited without a changed source and is recorded too.

## Method

- **What changed in the sources.** `tools/distribution/contract/PLATFORMS.md`: one sentence of the documents disclosure (the theme is remembered in the user's data folder, `.rdd/local.json` is no longer read or written). `apps/cli/src/commands/studio.ts`: one sentence of the help, to the same effect. Studio's `run.ts`, `server.ts`, `WorldLayout.tsx`, `components.tsx`: the theme's service, its page and its pill.
- **How the pages were checked.** Each was searched and read where these changes could contradict it. New statements were compared with the specification, the code and the results of the Story's tests.
- **Availability.** The theme switch is described as **In development**, in no released version. No existing availability term or publication restriction changed. The section identifier `appearance` stays.
- **Limits.** One agent, the builder, not an independent reviewer. SC-001 has not passed, so that the city, documents, terminals and launcher change **together** in one open page is checked from the code and the component tests, not end to end. Nothing was tried by hand in Safari or Chrome. `reference/project-structure` was read for `.rdd/local.json` and Studio's writes: it names neither wrongly, and no source of it changed.

## getting-started/installation

Changed: `PLATFORMS.md`. The page says nothing about what Studio writes or about themes. Accurate; not edited.

## studio

Edited: what Studio reads and writes now says that `.rdd/local.json` is used by the published Studio only, that the development state keeps the theme in `theme.json` in the per-user data folder, and that the published Studio has no theme setting.

## studio/visual-world

Edited: under `appearance`, the published Studio has no theme setting; the switch, its three choices, what changes, where the choice is kept and what happens when it cannot be are described as in development.

## reference/cli

Edited: the `rdd studio` row names the theme file among what is written, as in development. The command's options and exit codes did not change.

## reference/platforms

Edited: a row and a paragraph under In development. The verification it states: automated tests on macOS; the file, the messages and the real command in a Linux arm64 container; the page in Chromium and WebKit builds of the test runner.

## reference/troubleshooting

Changed: the help of `rdd studio` and four Studio files. No message, refusal or exit code that the page quotes changed. Accurate; not edited.
