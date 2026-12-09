// Story v2/004, plan PD-3 (Product Owner decision D-10, approved with PC-2): a build-time transform that lets xterm.js 6.0.0 run under
// the content security policy of Story 002 UNCHANGED (`style-src 'self'`, no `'unsafe-inline'`). The page's policy is never relaxed.
//
// xterm.js creates three `<style>` elements whose text a strict policy blocks, and writes one `style` attribute (24-bit cell colors).
// The transform replaces:
//   1. each `<document>.createElement("style")` with the adapter `styleElement(<document>)` of `src/page/terminal/style-sheets.ts`,
//      which keeps xterm.js's own `textContent` writes but applies them to a constructed stylesheet (CSSOM), not to a `<style>` element;
//   2. the one `setAttribute("style", …)` with the equivalent CSSOM write (`style.cssText`).
// Each pattern must match EXACTLY the expected number of times in the pinned source: any other count fails the build, so a library
// change cannot slip through silently (plan PD-3, R-10).

export const EXPECTED_STYLE_ELEMENTS = 3;
export const EXPECTED_STYLE_ATTRIBUTES = 1;

const STYLE_ELEMENT = /([\w$]+(?:\.[\w$]+)*)\.createElement\("style"\)/g;
const STYLE_ATTRIBUTE = /([\w$]+)\.setAttribute\("style",`\$\{\1\.getAttribute\("style"\)\|\|""\}\$\{([\w$]+)\};`\)/g;

/**
 * Applies the transform to the text of xterm.js's module. `adapterPath` is the absolute path of the adapter module.
 * Throws when a pattern does not match exactly the expected number of times.
 * @param {string} code
 * @param {string} adapterPath
 * @returns {string}
 */
export function transformXtermSource(code, adapterPath) {
  const elements = [...code.matchAll(STYLE_ELEMENT)].length;
  const attributes = [...code.matchAll(STYLE_ATTRIBUTE)].length;
  if (elements !== EXPECTED_STYLE_ELEMENTS || attributes !== EXPECTED_STYLE_ATTRIBUTES) {
    throw new Error(
      `xterm.js is not the pinned 6.0.0 source: expected ${EXPECTED_STYLE_ELEMENTS} style elements and ${EXPECTED_STYLE_ATTRIBUTES} style attribute, found ${elements} and ${attributes}`,
    );
  }
  const transformed = code
    .replace(STYLE_ELEMENT, "__rddStyleElement($1)")
    .replace(STYLE_ATTRIBUTE, (_match, element, declaration) => `${element}.style.cssText=\`\${${element}.style.cssText}\${${declaration}};\``);
  return `import { styleElement as __rddStyleElement } from ${JSON.stringify(adapterPath)};\n${transformed}`;
}

/**
 * The Vite plugin. It only touches xterm.js's own module and runs before other transforms.
 * @param {string} adapterPath
 * @returns {import("vite").Plugin}
 */
export function xtermStyleTransform(adapterPath) {
  return {
    name: "rdd-xterm-style-transform",
    enforce: "pre",
    transform(code, id) {
      const clean = id.split("?")[0].replaceAll("\\", "/");
      if (!clean.endsWith("/@xterm/xterm/lib/xterm.mjs")) return null;
      return { code: transformXtermSource(code, adapterPath), map: null };
    },
  };
}
