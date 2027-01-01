import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3.2/002, slice 12 (VC-09; NFR-1, NFR-2, NFR-5; FR-053): the Workbench is a second drawing of the same project and holds nothing else: no rule of its own, no message, no memory, no second copy of
// what the world's windows draw. Each rule is also held against a planted sample.

const here = path.dirname(fileURLToPath(import.meta.url));
const page = path.join(here, "..", "..", "src", "page", "workbench");
const shared = path.join(here, "..", "..", "..", "..", "packages", "presentation", "src", "workbench");
const withoutComments = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const sources = (folder: string): Array<{ name: string; code: string }> =>
  readdirSync(folder).filter((name) => /\.tsx?$/.test(name)).sort().map((name) => ({ name, code: withoutComments(readFileSync(path.join(folder, name), "utf8")) }));

/** What stands in none of the Workbench's modules, with a sample of each. */
const NEVER: ReadonlyArray<readonly [what: string, rule: RegExp, sample: string]> = [
  ["a message to the server", /\bWebSocket\b|\bfetch\s*\(|\bencode[A-Z]\w*\(|\.send\(|type:\s*"(?:dispatch|create|close|input|resize|attach|claim|doc-|tree-|studio-|session-name|launcher-|mode-set|search)/, 'send({ type: "dispatch" })'],
  ["a memory of the browser's", /\b(?:localStorage|sessionStorage|indexedDB|cookieStore)\b|document\.cookie|\bhistory\.(?:push|replace)State\b/, 'localStorage.getItem("x")'],
  ["the clipboard", /navigator\.clipboard|\bexecCommand\b/, "navigator.clipboard.writeText(text)"],
  ["a text field of its own", /<(?:input|textarea|select)\b/, "<input type=\"text\" />"],
  ["a copy of a title bar", /className="w-title(?:bar)?\b/, '<div className="w-titlebar">'],
  ["a copy of a terminal's head, keys or ring", /className="(?:ct-head|ct-keys|ct-ring|ct-close|ct-unwrap|ct-peek)/, '<span className="ct-keys">'],
  ["an emulator", /@xterm\/|\bnew Terminal\(/, 'import { Terminal } from "@xterm/xterm"'],
  ["the text of a command", /[`"']\/rdd-[a-z-]+ /, '"/rdd-plan " + path'],
  ["HTML from text", /\binnerHTML\b|dangerouslySetInnerHTML|insertAdjacentHTML/, "element.innerHTML = text"],
  ["the world's drawing", /import \{[^}]*\bWorld\b[^}]*\}|\b(?:WorldLayout|CityWorld|StoryBoard|PaperComposer|KiteSearch|TreeObject|LauncherObject|TerminalCloudFrame)\b/, 'import { World } from "@rdd-toolkit/presentation/world"'],
  ["the Sandbox", /@rdd-toolkit\/sandbox|apps\/sandbox/, 'import "@rdd-toolkit/sandbox"'],
  ["a decision by a recorded stage", /===\s*"(?:Not Started|Awaiting Approval|In Progress|Completed|Skipped|Released|In Development)"/, 'if (stage === "Completed")'],
];

describe("Studio's modules of the Workbench", () => {
  const found = sources(page);
  it("are found", () => {
    expect(found.map(({ name }) => name)).toContain("WorkbenchLayout.tsx");
    expect(found.length).toBeGreaterThan(10);
  });
  it.each(NEVER)("hold no %s", (_what, rule) => {
    for (const { name, code } of found) expect(rule.exec(code)?.[0], name).toBeUndefined();
  });
  it("are judged by rules that catch a planted sample", () => {
    for (const [what, rule, sample] of NEVER) expect(rule.test(sample), what).toBe(true);
  });
  it("draw a window and a terminal only through the package's tiles", () => {
    const uses = (name: string): string[] => found.filter(({ code }) => new RegExp(`<${name}\\b`).test(code)).map(({ name: file }) => file);
    expect(uses("FloatingWindow")).toEqual([]);
    expect(uses("TitleBar")).toEqual([]);
    expect(uses("TerminalTile")).toEqual(["Terminals.tsx"]);
    expect(uses("WindowTile")).toEqual(["Composer.tsx", "Documents.tsx", "KnowledgeWindow.tsx"]);
  });
});

describe("the package's modules of the Workbench", () => {
  const found = sources(shared);
  it("draw a window, its bar and a terminal's head with the world's own components, and recognize nothing themselves", () => {
    const code = (name: string): string => found.find((one) => one.name === name)?.code ?? "";
    for (const part of ["FloatingWindow", "TitleBar"]) expect(code("WindowTile.tsx")).toMatch(new RegExp(`import \\{[^}]*\\b${part}\\b[^}]*\\} from "\\.\\./foundation/index\\.js"`));
    expect(code("TerminalTile.tsx")).toMatch(/import \{[^}]*\bCloudKeys\b[^}]*\} from "\.\.\/foundation\/index\.js"/);
    expect(code("TerminalTile.tsx")).toMatch(/import \{[^}]*\bTerminalHead\b[^}]*\} from "\.\.\/windows\/TerminalParts\.js"/);
    // the names of the project's folders and files are the world's to know
    // ("stories" and "fixes" alone are the kinds that the world gave to what it recognized)
    const names = /["'`](?:ISSUES\.md|RELEASE-BLOCKERS\.md|000-migration)["'`]|["'`/](?:stories|fixes)\/|\/(?:stories|fixes)["'`]/;
    for (const { name, code: whole } of found) expect(names.exec(whole)?.[0], name).toBeUndefined();
    for (const sample of ['name === "ISSUES.md"', "`${version}/stories/${name}`", 'path.endsWith("/fixes")']) expect(names.test(sample), sample).toBe(true);
  });
});
