import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import type { Plugin } from "vite";
import { describe, expect, it } from "vitest";
import { hardeningHeaders } from "../src/server/headers.js";
import { EXPECTED_STYLE_MOD_ELEMENTS, nonDomEntityDecoder, styleModTransform, transformStyleModSource } from "../page-libraries.mjs";
import { EXPECTED_STYLE_ATTRIBUTES, EXPECTED_STYLE_ELEMENTS, transformXtermSource, xtermStyleTransform } from "../xterm-styles.mjs";

// Story v2/004, slice 1 (plan PD-3, AC-030, NFR-2): xterm.js runs under Story 002's content security policy UNCHANGED, by construction.
// This is the probe form of the bundle guard: the pinned xterm.js modules are built through the same plugin the page's build uses, and
// the output is searched for every construct that `style-src 'self'` or `script-src 'self'` would block. What a real browser reports is
// the by-hand obligation of plan R-1 (not verified here, and no claim depends on it). The built page itself is checked in slice 7.

const studio = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const adapter = path.join(studio, "src", "page", "terminal", "style-sheets.ts");
const xtermSource = (): string => readFileSync(path.join(studio, "..", "..", "node_modules", "@xterm", "xterm", "lib", "xterm.mjs"), "utf8");

const probeEntry: Plugin = {
  name: "rdd-probe-entry",
  resolveId: (id) => (id === "virtual:rdd-probe" ? "\0rdd-probe" : null),
  load: (id) =>
    id === "\0rdd-probe"
      ? [
          'import { Terminal } from "@xterm/xterm";',
          'import { FitAddon } from "@xterm/addon-fit";',
          'import { Unicode11Addon } from "@xterm/addon-unicode11";',
          'import { WebLinksAddon } from "@xterm/addon-web-links";',
          'import "@xterm/xterm/css/xterm.css";',
          "globalThis.__probe = [Terminal, FitAddon, Unicode11Addon, WebLinksAddon];",
        ].join("\n")
      : null,
};

async function probeBuild(): Promise<{ js: string; css: string }> {
  const result = await build({
    configFile: false,
    root: studio,
    logLevel: "silent",
    mode: "production",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins: [xtermStyleTransform(adapter), probeEntry],
    build: { write: false, target: "es2022", cssCodeSplit: false, assetsInlineLimit: 0, modulePreload: { polyfill: false }, rollupOptions: { input: "virtual:rdd-probe", output: { codeSplitting: false } } },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as Array<{ output: Array<{ type: string; fileName: string; code?: string; source?: string | Uint8Array }> }>;
  const items = outputs.flatMap((output) => output.output);
  const js = items.filter((item) => item.type === "chunk").map((item) => item.code ?? "").join("\n");
  const css = items.filter((item) => item.type === "asset" && item.fileName.endsWith(".css")).map((item) => Buffer.from(item.source ?? "").toString("utf8")).join("\n");
  return { js, css };
}

describe("the transform of xterm.js's style handling (PD-3)", () => {
  it("replaces exactly the three style elements and the one style attribute of the pinned 6.0.0 source, and only those", () => {
    expect([EXPECTED_STYLE_ELEMENTS, EXPECTED_STYLE_ATTRIBUTES]).toEqual([3, 1]);
    const transformed = transformXtermSource(xtermSource(), adapter);
    expect(transformed.match(/__rddStyleElement\(/g)).toHaveLength(3);
    expect(transformed).not.toMatch(/createElement\("style"\)/);
    expect(transformed).not.toMatch(/setAttribute\("style"/);
    expect(transformed).toContain(".style.cssText=`${");
    expect(transformed.startsWith(`import { styleElement as __rddStyleElement } from ${JSON.stringify(adapter)};\n`)).toBe(true);
  });

  it("fails the build when a pattern does not match exactly the expected number of times (another xterm.js)", () => {
    const source = xtermSource();
    expect(() => transformXtermSource(source.replace('createElement("style")', "createElement('div')"), adapter)).toThrow(/not the pinned 6\.0\.0 source: expected 3 style elements and 1 style attribute, found 2 and 1/);
    expect(() => transformXtermSource(`${source}\nx.createElement("style");`, adapter)).toThrow(/found 4 and 1/);
    expect(() => transformXtermSource(source.replace('.setAttribute("style"', '.setAttribute("data-style"'), adapter)).toThrow(/found 3 and 0/);
  });

  it("leaves every other module alone", () => {
    const plugin = xtermStyleTransform(adapter);
    const transform = plugin.transform as (code: string, id: string) => unknown;
    expect(transform.call({}, 'a.createElement("style")', "/repo/node_modules/@xterm/addon-fit/lib/addon-fit.mjs")).toBeNull();
    expect(transform.call({}, 'a.createElement("style")', "/repo/apps/studio/src/page/App.tsx")).toBeNull();
  });
});

describe("the bundle of xterm.js under style-src 'self' and script-src 'self' (probe build)", () => {
  it("contains no construct that an unchanged policy blocks: no inline style element or attribute, no style or script through HTML strings, no eval, no Function constructor, no remote origin", async () => {
    const { js, css } = await probeBuild();
    expect(js.length).toBeGreaterThan(100_000);
    expect(js).not.toMatch(/createElement\(\s*["'`]style["'`]\s*\)/);
    expect(js).not.toMatch(/setAttribute\(\s*["'`]style["'`]/);
    expect(js).not.toMatch(/\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write/);
    expect(js).not.toMatch(/\beval\s*\(|new\s+Function\s*\(|\bFunction\s*\(\s*["'`]/);
    expect(js).not.toMatch(/\b(setTimeout|setInterval)\(\s*["'`]/);
    expect(js).toContain("adoptedStyleSheets");
    expect(css).toContain(".xterm");
    for (const text of [js, css]) {
      // xterm.js only READS `importScripts` to detect a worker (`typeof self.importScripts`); a CALL would load a script by address.
      expect(text).not.toMatch(/@import|url\(\s*["']?https?:|\bimportScripts\s*\(/);
      for (const match of text.matchAll(/https?:\/\/[^\s"'`)<>\\]*/g)) expect(/^http:\/\/www\.w3\.org\//.test(match[0]), match[0]).toBe(true);
    }
  });
});

describe("the policy and headers are unchanged (AC-030, NFR-2)", () => {
  it("equals the values recorded by Story 002 byte for byte; script-src stays 'self' with no inline, eval, nonce, hash or remote source", () => {
    const headers = hardeningHeaders(51234);
    expect(headers).toEqual({
      "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self' ws://127.0.0.1:51234; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cache-Control": "no-store",
    });
    const policy = headers["Content-Security-Policy"] as string;
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|nonce-|sha256-|https?:/);
    expect(policy).toContain("script-src 'self';");
  });
});

describe("the built page (slice 7): the same guard over what ships", () => {
  const built = (): string | undefined => {
    try {
      return readFileSync(path.join(studio, "dist", "page", "assets", "studio.js"), "utf8");
    } catch {
      return undefined;
    }
  };

  it("holds none of xterm.js's own inline-style constructs: its style elements go through the adapter, and the only `style` element left is React's resource code, which the page never uses", () => {
    const js = built();
    expect(js, "the page is built before the tests run").toBeDefined();
    const code = js as string;
    expect(code).toContain("adoptedStyleSheets");
    const elements = [...code.matchAll(/createElement\(\s*["'`]style["'`]\s*\)/g)];
    expect(elements).toHaveLength(1);
    expect(code.slice((elements[0]?.index ?? 0) - 400, elements[0]?.index)).toContain("data-precedence");
    expect(code).not.toMatch(/setAttribute\(\s*["'`]style["'`]/);
    // (React's own code assigns `innerHTML` for a path the page never takes: `dangerouslySetInnerHTML`, which a guard of the page's sources forbids.)
    expect(code).not.toMatch(/insertAdjacentHTML|document\.write\(/);
    expect(code).not.toMatch(/\beval\s*\(|new\s+Function\s*\(/);
    // Story v2/005: the CSS grammar's keyword table holds the word "@import" as a token name; only an import STATEMENT or an address is a load.
    expect(code).not.toMatch(/@import(?:\s*url\s*\(|\s+\\?["'`]|\\?["'`](?![:,\])}]|$))|url\(\s*["']?https?:|\bimportScripts\s*\(/);
  });

  it("holds the editor and the Markdown parser under the same guard: the entity decoder is the non-DOM table lookup, the style injector goes through the adapter, and the page names no origin of its own (Story v2/005, slice 6)", () => {
    const code = built() as string;
    expect(code).toContain("AElig");
    expect(code).toContain("adoptedStyleSheets");
    expect(code).not.toMatch(/\.(innerHTML|outerHTML)\s*=\s*[`"'][^`"']*<style/);
  });

  it("carries the emulator's static rules in the one stylesheet, and the page's HTML has no inline script or style", () => {
    const css = readFileSync(path.join(studio, "dist", "page", "assets", "studio.css"), "utf8");
    expect(css).toContain(".xterm");
    const html = readFileSync(path.join(studio, "dist", "page", "index.html"), "utf8");
    expect(html).not.toMatch(/<style\b|\bstyle=|\bon[a-z]+=|<script\b(?![^>]*\bsrc=)/i);
  });
});


// Story v2/005, slice 1 (plan PD-2, PD-4, R-1, R-4): the editor and the Markdown parser enter the page under the same unchanged policy.
// The probe imports the pinned CodeMirror 6 family (the closed language set, statically) and the micromark/mdast family with the four
// GFM extensions through the plugins the page's build uses. What a real browser reports (does every supported browser apply `style-src`
// to constructed stylesheets? does the editor work?) is NOT verified here: it stays an outstanding obligation under RB-002 and Q-007.
const root = path.join(studio, "..", "..");
const styleModSource = (): string => readFileSync(path.join(root, "node_modules", "style-mod", "src", "style-mod.js"), "utf8");

const editorProbe: Plugin = {
  name: "rdd-editor-probe-entry",
  resolveId: (id) => (id === "virtual:rdd-editor-probe" ? "\0rdd-editor-probe" : null),
  load: (id) =>
    id === "\0rdd-editor-probe"
      ? [
          'import { EditorState } from "@codemirror/state";',
          'import { EditorView, drawSelection, keymap } from "@codemirror/view";',
          'import { history, historyKeymap, defaultKeymap } from "@codemirror/commands";',
          'import { StreamLanguage, syntaxHighlighting } from "@codemirror/language";',
          'import { search, openSearchPanel } from "@codemirror/search";',
          'import { markdown } from "@codemirror/lang-markdown";',
          'import { html } from "@codemirror/lang-html";',
          'import { css } from "@codemirror/lang-css";',
          'import { javascript } from "@codemirror/lang-javascript";',
          'import { json } from "@codemirror/lang-json";',
          'import { yaml } from "@codemirror/lang-yaml";',
          'import { shell } from "@codemirror/legacy-modes/mode/shell";',
          'import { diff } from "@codemirror/legacy-modes/mode/diff";',
          'import { classHighlighter } from "@lezer/highlight";',
          'import { fromMarkdown } from "mdast-util-from-markdown";',
          'import { gfmTable } from "micromark-extension-gfm-table";',
          'import { gfmTaskListItem } from "micromark-extension-gfm-task-list-item";',
          'import { gfmStrikethrough } from "micromark-extension-gfm-strikethrough";',
          'import { gfmAutolinkLiteral } from "micromark-extension-gfm-autolink-literal";',
          'import { gfmTableFromMarkdown } from "mdast-util-gfm-table";',
          'import { gfmTaskListItemFromMarkdown } from "mdast-util-gfm-task-list-item";',
          'import { gfmStrikethroughFromMarkdown } from "mdast-util-gfm-strikethrough";',
          'import { gfmAutolinkLiteralFromMarkdown } from "mdast-util-gfm-autolink-literal";',
          "globalThis.__probe = [EditorState, EditorView, drawSelection, keymap, history, historyKeymap, defaultKeymap, StreamLanguage, syntaxHighlighting, search, openSearchPanel, markdown, html, css, javascript, json, yaml, shell, diff, classHighlighter, fromMarkdown, gfmTable, gfmTaskListItem, gfmStrikethrough, gfmAutolinkLiteral, gfmTableFromMarkdown, gfmTaskListItemFromMarkdown, gfmStrikethroughFromMarkdown, gfmAutolinkLiteralFromMarkdown];",
        ].join("\n")
      : null,
};

async function editorProbeBuild(withTransforms: boolean): Promise<string> {
  const plugins: Plugin[] = withTransforms ? [styleModTransform(adapter), nonDomEntityDecoder(), editorProbe] : [editorProbe];
  const result = await build({
    configFile: false,
    root: studio,
    logLevel: "silent",
    mode: "production",
    define: { "process.env.NODE_ENV": '"production"' },
    plugins,
    build: { write: false, target: "es2022", cssCodeSplit: false, assetsInlineLimit: 0, modulePreload: { polyfill: false }, rollupOptions: { input: "virtual:rdd-editor-probe", output: { codeSplitting: false } } },
  });
  const outputs = (Array.isArray(result) ? result : [result]) as Array<{ output: Array<{ type: string; code?: string }> }>;
  return outputs.flatMap((output) => output.output).filter((item) => item.type === "chunk").map((item) => item.code ?? "").join("\n");
}

describe("the transform of CodeMirror's style injector (PD-2, R-1)", () => {
  it("replaces exactly the one style element of the pinned style-mod source, and only that", () => {
    expect(EXPECTED_STYLE_MOD_ELEMENTS).toBe(1);
    const transformed = transformStyleModSource(styleModSource(), adapter);
    expect(transformed.match(/__rddStyleElement\(/g)).toHaveLength(1);
    expect(transformed).not.toMatch(/createElement\("style"\)/);
    expect(transformed.startsWith(`import { styleElement as __rddStyleElement } from ${JSON.stringify(adapter)};\n`)).toBe(true);
  });

  it("fails the build when the pattern does not match exactly once (another style-mod)", () => {
    const source = styleModSource();
    expect(() => transformStyleModSource(source.replace('createElement("style")', "createElement('div')"), adapter)).toThrow(/not the pinned 4\.1\.5 source: expected 1 style element, found 0/);
    expect(() => transformStyleModSource(`${source}\nx.createElement("style");`, adapter)).toThrow(/found 2/);
  });

  it("leaves every other module alone", () => {
    const transform = styleModTransform(adapter).transform as (code: string, id: string) => unknown;
    expect(transform.call({}, 'a.createElement("style")', "/repo/node_modules/@codemirror/view/dist/index.js")).toBeNull();
    expect(transform.call({}, 'a.createElement("style")', "/repo/apps/studio/src/page/App.tsx")).toBeNull();
  });

  it("resolves the entity decoder to its non-DOM entry, and nothing else", () => {
    const plugin = nonDomEntityDecoder();
    const resolve = plugin.resolveId as (source: string) => string | null;
    expect(resolve("decode-named-character-reference")).toMatch(/decode-named-character-reference\/index\.js$/);
    expect(resolve("micromark")).toBeNull();
  });
});

describe("the bundle of the editor and the Markdown parser under style-src 'self' and script-src 'self' (probe build)", () => {
  it("contains no construct that an unchanged policy blocks: no style element, no inline style attribute, no HTML-string API, no eval, no Function constructor, no remote origin", async () => {
    const js = await editorProbeBuild(true);
    expect(js.length).toBeGreaterThan(200_000);
    const forbidden: Array<[string, RegExp]> = [
      ["style element", /createElement\(\s*["'`]style["'`]\s*\)/],
      ["style attribute", /setAttribute\(\s*["'`]style["'`]/],
      ["HTML-string API", /\.(innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write|dangerouslySetInnerHTML/],
      ["code from a string", /\beval\s*\(|new\s+Function\s*\(|\bFunction\s*\(\s*["'`]/],
      ["timer with a string", /\b(setTimeout|setInterval)\(\s*["'`]/],
      // (the CSS grammar's keyword table holds the word "@import" as a token name: only an import statement or an address is a load)
      ["import or script load by address", /@import(?:\s*url\s*\(|\s+\\?["'`]|\\?["'`](?![:,\])}]|$))|url\(\s*["']?https?:|\bimportScripts\s*\(/],
    ];
    const found = forbidden.flatMap(([name, pattern]) => {
      const hit = pattern.exec(js);
      return hit ? [`${name}: ...${js.slice(Math.max(0, hit.index - 60), hit.index + 80)}...`] : [];
    });
    expect(found).toEqual([]);
    expect(js).toContain("adoptedStyleSheets");
    // R-4: no address introduced by the new libraries (only XML-namespace-style identifiers of the web platform itself are tolerated).
    // The autolink extension holds the bare scheme prefixes `http://` and `https://` (it prepends one to a `www.` autolink); a prefix is no address.
    for (const match of js.matchAll(/https?:\/\/[^\s"'`)<>\\]*/g)) expect(/^(?:https?:\/\/|http:\/\/www\.w3\.org\/.*)$/.test(match[0]), match[0]).toBe(true);
  });

  it("would contain the DOM entity decoder's innerHTML without the non-DOM resolution (the guard has teeth)", async () => {
    const js = await editorProbeBuild(false);
    expect(js).toMatch(/createElement\(\s*["'`]style["'`]\s*\)/);
    expect(js).toMatch(/\.innerHTML\s*=/);
  });
});
