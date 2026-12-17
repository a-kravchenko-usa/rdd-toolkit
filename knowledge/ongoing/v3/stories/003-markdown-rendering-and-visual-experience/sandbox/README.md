# Markdown visual laboratory (Story v3/003)

A Sandbox for choosing how RDD Studio renders Markdown. It is one self-contained HTML file and works offline.

**A direction is approved.** To see it, double-click [approved/index.html](./approved/index.html). The frozen configuration and stylesheet are in `approved/`; see [the Sandbox notes](../02b-sandbox-notes.md#approved-configuration).

## Open it

Double-click `index.html`, or from the repository root:

```bash
open -a Safari knowledge/ongoing/v3/stories/003-markdown-rendering-and-visual-experience/sandbox/index.html
```

No server, install or build is needed to use it.

## Use it

1. Pick a starting direction at the top right: GitHub, VS Code, Notion or Studio.
2. Open a group of controls and change anything. Changes apply at once. A changed value has a ↺ button that resets it.
3. When you like something, name it under **My variants** and press **Save**.
4. **Export** downloads the current settings and all saved variants as one file. **Import** reads that file, or settings pasted from **Copy settings**.

Press **F** to flip between the current rendering and the candidate in the same place.

## What is what

| Path | Contents |
|---|---|
| `index.html` | The built laboratory. Generated; do not edit |
| `build.mjs` | Rebuilds `index.html` with the Vite and React already installed for Studio: `node <this folder>/build.mjs` |
| `src/lab/` | The laboratory's interface, its controls and the four starting directions |
| `src/candidate/` | Copies of Studio's `markdown.ts` and `Preview.tsx` with the planned changes, and the candidate styles |
| `fixtures/real/` | Unmodified copies of three released V2 documents; sources and SHA-256 in `sources.json` |
| `fixtures/synthetic/` | Edge-case documents |

The left pane imports Studio's production renderer and stylesheet directly. The build refuses to run if the two copied production files have changed since the copies were taken (`src/candidate/origin.json`).

Nothing here is production code, and nothing in the Toolkit imports it. The controls and saved variants exist only in this laboratory.
