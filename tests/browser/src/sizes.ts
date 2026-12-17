import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { buildFixturePage } from "./fixture-page.js";

// What a consumer's build includes of the presentation package (Story v3/005, FR-059, NFR-004): a page that imports one entry whole, built with the bundler Studio's page is built with, minified, and the bytes
// its JavaScript and CSS files come to, raw and gzip at level 9. React and React DOM come with every entry that draws; `REACT` is the same build of React alone, so that an entry's own part is the difference.

export interface Sizes {
  readonly js: number;
  readonly jsGzip: number;
  readonly css: number;
  readonly cssGzip: number;
}

export const ENTRIES = ["appearance", "snapshot", "world", "windows", "commands", "preview", "source"] as const;
export type Entry = (typeof ENTRIES)[number];

export const REACT = 'import { createElement } from "react"; import { createRoot } from "react-dom/client"; document.getElementById("fixture").textContent = String(typeof createElement) + String(typeof createRoot);';
export const entryPage = (entry: Entry): string => `import * as entry from "@rdd-toolkit/presentation/${entry}"; document.getElementById("fixture").textContent = String(Object.keys(entry).length);`;

/** The built files of a page, and their sizes. */
export async function measure(script: string): Promise<{ sizes: Sizes; js: string }> {
  const page = await buildFixturePage(script);
  try {
    const assets = path.join(page.directory, "assets");
    const files = readdirSync(assets);
    const total = (extension: string): { raw: number; gzip: number; text: string } => {
      const buffers = files.filter((file) => file.endsWith(extension)).map((file) => readFileSync(path.join(assets, file)));
      return { raw: buffers.reduce((sum, buffer) => sum + buffer.length, 0), gzip: buffers.reduce((sum, buffer) => sum + gzipSync(buffer, { level: 9 }).length, 0), text: buffers.map((buffer) => buffer.toString("utf8")).join("\n") };
    };
    const js = total(".js");
    const css = total(".css");
    return { sizes: { js: js.raw, jsGzip: js.gzip, css: css.raw, cssGzip: css.gzip }, js: js.text };
  } finally {
    page.remove();
  }
}
