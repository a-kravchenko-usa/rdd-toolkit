import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v2/002, slice 4: the built page (FR-021, FR-022; AC-029, AC-040). Reads the output of `vite build`.

const page = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist", "page");
const read = (relative: string): string => readFileSync(path.join(page, relative), "utf8");
const all = (): string[] =>
  readdirSync(page, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(page, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();

/** URL-shaped strings that are not addresses the page contacts: XML namespace identifiers, and the text React builds for an error message. */
const IDENTIFIERS = [/^http:\/\/www\.w3\.org\//, /^https:\/\/react\.dev\/errors\//];

describe("the built page", () => {
  it("is exactly an index page, the first picture's script, one page script and one stylesheet, with fixed names, and every entry is a regular file", () => {
    expect(all()).toEqual(["assets/first-paint.js", "assets/studio.css", "assets/studio.js", "index.html"]);
    for (const file of all()) expect(lstatSync(path.join(page, file)).isFile()).toBe(true);
  });

  it("holds no remnant of the provisional Knowledge window: no window, control, list or sentence of it (Story v2/009, FR-022, AC-022)", () => {
    const text = `${read("assets/studio.js")}${read("assets/studio.css")}${read("index.html")}`;
    for (const remnant of ["world-knowledge", "Expand Knowledge", "Collapse Knowledge", "Documents open from the project view", "open-entry", "ProjectState", "Project state"]) expect(text, remnant).not.toContain(remnant);
  });

  it("links only its three assets and has no inline script, no inline style, no remote URL and no event handler attribute", () => {
    const html = read("index.html");
    expect([...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].map((match) => [match[1]?.includes('src="/assets/studio.js"'), (match[2] ?? "").trim()])).toEqual([[false, ""], [true, ""]]);
    // the first picture's script blocks, stands before the stylesheet and is Studio's own file (Story v3.1/007)
    expect(html).toContain('<script src="/assets/first-paint.js"></script>');
    expect(html.indexOf("/assets/first-paint.js")).toBeLessThan(html.indexOf("/assets/studio.css"));
    expect([...html.matchAll(/<link\b[^>]*>/g)].map((match) => /href="([^"]*)"/.exec(match[0])?.[1])).toEqual(["/assets/studio.css"]);
    expect(html).not.toMatch(/<style\b|\bstyle=|\bon[a-z]+=|javascript:|https?:\/\/|\/\/[a-z]/i);
    expect(html).toContain('<div id="root"></div>');
  });

  it("references no origin: every URL-shaped string is a namespace identifier or React's error text, and no protocol-relative URL exists (AC-040)", () => {
    for (const file of all()) {
      const text = read(file);
      // Story v2/005: the autolink extension holds the bare scheme prefixes `http://` and `https://` (it prepends one to a `www.` autolink); a prefix names no origin.
      for (const match of text.matchAll(/https?:\/\/[^\s"'`)<>\\]*/g)) expect(/^https?:\/\/$/.test(match[0]) || IDENTIFIERS.some((pattern) => pattern.test(match[0])), `${file}: ${match[0]}`).toBe(true);
      expect(text, file).not.toMatch(/["'`(]\/\/[a-z0-9.-]+\.[a-z]/i);
      // xterm.js only READS `importScripts` (to detect a worker); a CALL would load a script by address.
      // Story v2/005: the CSS grammar's keyword table holds the word "@import" as a token name; only an import STATEMENT or an address is a load.
      expect(text, file).not.toMatch(/@import(?:\s*url\s*\(|\s+\\?["'`]|\\?["'`](?![:,\])}]|$))|url\(\s*["']?https?:|\bimportScripts\s*\(/);
    }
  });

  it("registers no service worker and uses no dynamic code (AC-029)", () => {
    for (const file of ["assets/first-paint.js", "assets/studio.js", "index.html"]) {
      const text = read(file);
      expect(text, file).not.toMatch(/serviceWorker\.register|navigator\.serviceWorker/);
      expect(text, file).not.toMatch(/\bnew Function\s*\(|\beval\s*\(/);
    }
  });

  it("follows the reduced-motion preference and never the system's light and dark one, in relative units (Story v3.1/007, FR-023)", () => {
    const css = read("assets/studio.css");
    for (const file of all().filter((each) => each !== "assets/studio.js")) expect(read(file), file).not.toContain("prefers-color-scheme");
    // The program names it in one place only: the pattern that reads the condition a document's own picture states (FR-005). It never asks the system.
    const script = read("assets/studio.js");
    expect(script.split("prefers-color-scheme")).toHaveLength(2);
    expect(script).toContain(String.raw`prefers-color-scheme\s*:\s*(light|dark)`);
    expect(css).toContain("prefers-reduced-motion:reduce");
    // The page's own stylesheet is in relative units; the emulator's rules, merged into the same file, are the library's (pixel sizes of its cells).
    expect(readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "page", "studio.css"), "utf8")).not.toMatch(/\d(px)\b/);
  });

  it("is built from the sources: a build output exists next to the server's own", () => {
    expect(existsSync(path.join(page, "..", "server", "run.js"))).toBe(true);
  });
});
