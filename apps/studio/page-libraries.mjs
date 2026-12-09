// Story v2/005, slice 1 (plan PD-2, PD-4, R-1; Product Owner decision D-7 respected: the content security policy is NOT changed).
//
// Two build-time guards for the libraries of the document workspace, in the manner of `xterm-styles.mjs` (Story v2/004):
//
//   1. `style-mod` (CodeMirror 6's style injector) creates a `<style>` element when it is mounted in a document, whose text the page's
//      `style-src 'self'` blocks. Its one `createElement("style")` site is replaced by the adapter `styleElement` of
//      `src/page/terminal/style-sheets.ts` (constructed stylesheets, CSSOM), the same adapter xterm.js uses. The pattern must match
//      EXACTLY the expected number of times in the pinned source; any other count fails the build, so a library change cannot slip by.
//      (CodeMirror's own style writes are CSSOM assignments of `style.cssText`, which the policy does not govern.)
//   2. `decode-named-character-reference` has a browser export that decodes through a detached element's `innerHTML`. The page resolves
//      its non-DOM export (a table lookup in `character-entities`) so no HTML-string API enters the bundle.

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

export const EXPECTED_STYLE_MOD_ELEMENTS = 1;

const STYLE_ELEMENT = /([\w$]+(?:\.[\w$]+)*)\.createElement\("style"\)/g;

/**
 * Applies the transform to the text of `style-mod`'s module. Throws when the pattern does not match exactly the expected number of times.
 * @param {string} code
 * @param {string} adapterPath absolute path of the adapter module
 * @returns {string}
 */
export function transformStyleModSource(code, adapterPath) {
  const elements = [...code.matchAll(STYLE_ELEMENT)].length;
  if (elements !== EXPECTED_STYLE_MOD_ELEMENTS) {
    throw new Error(`style-mod is not the pinned 4.1.5 source: expected ${EXPECTED_STYLE_MOD_ELEMENTS} style element, found ${elements}`);
  }
  return `import { styleElement as __rddStyleElement } from ${JSON.stringify(adapterPath)};\n${code.replace(STYLE_ELEMENT, "__rddStyleElement($1)")}`;
}

/**
 * @param {string} adapterPath
 * @returns {import("vite").Plugin}
 */
export function styleModTransform(adapterPath) {
  return {
    name: "rdd-style-mod-transform",
    enforce: "pre",
    transform(code, id) {
      const clean = id.split("?")[0].replaceAll("\\", "/");
      if (!clean.endsWith("/style-mod/src/style-mod.js")) return null;
      return { code: transformStyleModSource(code, adapterPath), map: null };
    },
  };
}

/**
 * Resolves `decode-named-character-reference` to its non-DOM entry (`index.js`) whatever the build's conditions; fails when that entry
 * is missing or mentions `innerHTML` (another version of the package).
 * @returns {import("vite").Plugin}
 */
export function nonDomEntityDecoder() {
  const require = createRequire(import.meta.url);
  // Node's own conditions select the package's `default` export, `index.js`; the browser condition (`index.dom.js`) is what is avoided.
  const entry = require.resolve("decode-named-character-reference");
  if (path.basename(entry) !== "index.js") throw new Error("decode-named-character-reference: its default entry is not index.js");
  const text = readFileSync(entry, "utf8");
  if (/innerHTML/.test(text)) throw new Error("decode-named-character-reference: its non-DOM entry is not the pinned 1.3.0 source");
  return {
    name: "rdd-non-dom-entity-decoder",
    enforce: "pre",
    resolveId: (source) => (source === "decode-named-character-reference" ? entry : null),
  };
}
