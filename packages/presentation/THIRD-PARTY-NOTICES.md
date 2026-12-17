# Third-party notices

`@rdd-toolkit/presentation` is distributed under the MIT license (see `LICENSE`).

## Runtime dependencies

Used only by the entries `./preview` and `./source`, at exactly these versions. They are installed beside the package by the consumer's package manager, each with its own license text; none is compiled into the package.

- `@codemirror/commands` 6.11.2 (MIT)
- `@codemirror/lang-css` 6.3.1 (MIT)
- `@codemirror/lang-html` 6.4.12 (MIT)
- `@codemirror/lang-javascript` 6.2.5 (MIT)
- `@codemirror/lang-json` 6.0.2 (MIT)
- `@codemirror/lang-markdown` 6.5.3 (MIT)
- `@codemirror/lang-yaml` 6.1.3 (MIT)
- `@codemirror/language` 6.13.1 (MIT)
- `@codemirror/legacy-modes` 6.5.5 (MIT)
- `@codemirror/search` 6.7.3 (MIT)
- `@codemirror/state` 6.7.6 (MIT)
- `@codemirror/view` 6.44.2 (MIT)
- `@lezer/highlight` 1.2.5 (MIT)
- `mdast-util-from-markdown` 2.1.0 (MIT)
- `mdast-util-gfm-autolink-literal` 2.1.2 (MIT)
- `mdast-util-gfm-strikethrough` 2.0.1 (MIT)
- `mdast-util-gfm-table` 2.0.1 (MIT)
- `mdast-util-gfm-task-list-item` 2.0.1 (MIT)
- `micromark` 4.0.3 (MIT)
- `micromark-extension-gfm-autolink-literal` 2.1.0 (MIT)
- `micromark-extension-gfm-strikethrough` 2.1.0 (MIT)
- `micromark-extension-gfm-table` 2.1.2 (MIT)
- `micromark-extension-gfm-task-list-item` 2.1.0 (MIT)

## Peer dependencies

`react` and `react-dom` (MIT) are provided by the consumer. They are not included in this package.

## Code compiled into the package

`dist/internal/` holds modules compiled from other workspaces of RDD Toolkit: Core, the methodology package, the schemas and the agents package. They are the Toolkit's own code, under the same MIT license. No third-party code is compiled into the package.
