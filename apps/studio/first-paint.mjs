// The first picture (Story v3.1/007, plan §5): a very small script of Studio's own, loaded in the page's head before the stylesheet, that sets the theme from the remembered choice
// (which the server writes into the root element) and, for Auto, from the browser's clock. It is generated here at build time from the appearance module that the page bundle itself
// loads, so that the rule of day and night exists once. No inline code: the security policy stays as it is.

export const FIRST_PAINT_FILE = "assets/first-paint.js";

/** The one module the rule comes from, by the end of its path: the same for the workspace's build output and for an extracted package. */
const ENVIRONMENT_MODULE = /\/appearance\/environment\.js$/;

/** The script's text for the appearance module's own code. The module must stand alone: an import in it would not be in the script. */
export function firstPaintSource(moduleCode) {
  if (/^\s*import\b/m.test(moduleCode)) throw new Error("the environment module imports another module, so it cannot run on its own");
  const own = moduleCode.replace(/^\/\/# sourceMappingURL=.*$/gm, "").replace(/^export (?=function |const |let )/gm, "").replace(/^export \{[^}]*\};?$/gm, "").trim();
  if (/^export\b/m.test(own) || !/^function environmentAt\(/m.test(own)) throw new Error("the environment module has not the shape the first picture is made from");
  return `(function () {
"use strict";
${own}
var root = document.documentElement;
var choice = root.getAttribute("data-theme-choice");
var theme = choice === "light" || choice === "dark" ? choice : environmentAt(new Date()).ui === "day" ? "light" : "dark";
root.setAttribute("data-theme", theme);
var scheme = document.querySelector('meta[name="color-scheme"]');
if (scheme) scheme.setAttribute("content", theme);
})();
`;
}

/** Emits the script as a file of the page and names it in the page's head, before the script and the stylesheet that the build adds. */
export function firstPaint() {
  return {
    name: "rdd-first-paint",
    generateBundle() {
      const found = [...this.getModuleIds()].filter((id) => ENVIRONMENT_MODULE.test(id.split("\\").join("/")));
      const code = found.length === 1 ? this.getModuleInfo(found[0])?.code : undefined;
      if (typeof code !== "string") this.error(`the first picture needs the one environment module, and the build has ${found.length}`);
      this.emitFile({ type: "asset", fileName: FIRST_PAINT_FILE, source: firstPaintSource(code) });
    },
    transformIndexHtml: {
      order: "post",
      handler(html) {
        if (html.split("</title>").length !== 2) throw new Error("the page has not exactly one title to place the first picture's script after");
        return html.replace("</title>", `</title>\n    <script src="/${FIRST_PAINT_FILE}"></script>`);
      },
    },
  };
}
