import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 22 (FR-035, FR-042, FR-043, FR-044; AC-032, AC-039, AC-040): the isolation, style and identifier guards, over the package's sources and over every built entry's closure, each rule
// with a planted sample. The first guards of these kinds are in `guards.test.ts` (network, storage, evaluation); this file completes the rules of FR-042 (workers, navigation, a process, `import.meta`, dynamic
// import), the rules of FR-035 (no style element, style string, `cssText` or `insertRule`) and the list of identifiers that no built entry may name (FR-044).

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repository = path.resolve(root, "..", "..");
const withoutComments = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const ENTRIES = ["appearance", "snapshot", "world", "windows", "commands", "preview", "source"] as const;
const COMPONENTS = ["world", "windows", "commands", "preview", "source"] as const;

function filesUnder(directory: string, matching: RegExp): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && matching.test(entry.name)).map((entry) => path.join(entry.parentPath, entry.name)).sort();
}
const specifiersOf = (file: string): string[] => ts.preProcessFile(readFileSync(file, "utf8"), true, true).importedFiles.map((use) => use.fileName);

/** The built modules an entry reaches, and the bare specifiers it names: both of its modules (the Node one and the browser one), and every module they import by relative path. */
function closure(entry: string): { files: string[]; bare: string[] } {
  const seen = new Set<string>();
  const bare = new Set<string>();
  const queue = ["index.js", "browser.js"].map((name) => path.join(root, "dist", entry, name)).filter((file) => existsSync(file));
  while (queue.length > 0) {
    const file = queue.shift() as string;
    if (seen.has(file)) continue;
    seen.add(file);
    for (const specifier of specifiersOf(file)) {
      if (specifier.endsWith(".css")) continue;
      if (specifier.startsWith(".")) queue.push(path.resolve(path.dirname(file), specifier));
      else bare.add(specifier);
    }
  }
  return { files: [...seen].sort(), bare: [...bare].sort() };
}
const within = (file: string): string => path.relative(path.join(root, "dist"), file).split(path.sep).join("/");

/** FR-042: what no browser entry may do besides the network, storage and evaluation that `guards.test.ts` holds. */
export const ISOLATION: ReadonlyArray<readonly [rule: string, pattern: RegExp, sample: string]> = [
  ["a worker", /\bnew\s+(?:Shared)?Worker\b|\bserviceWorker\b|\bimportScripts\s*\(/, "new Worker(url)"],
  ["a navigation", /\blocation\s*\.\s*(?:href|assign|replace|reload)\b|\blocation\s*=[^=]|\bwindow\.open\s*\(|\bhistory\s*\.\s*(?:push|replace)State\b/, "location.href = u"],
  ["a process", /\bprocess\s*\.\s*(?:env|cwd|argv|exit|platform|nextTick|binding)\b/, "process.env.X"],
  ["import.meta", /\bimport\.meta\b/, "import.meta.url"],
  ["a dynamic import", /(?<![\w$.])import\s*\(/, 'await import("x")'],
  ["a terminal or a process", /\bnode-pty\b|\bchild_process\b|\bspawn\s*\(/, "spawn(cmd)"],
];

/** FR-035: the package delivers its rules as stylesheet files and writes no style at runtime. React style objects are allowed. */
export const STYLE: ReadonlyArray<readonly [rule: string, pattern: RegExp, sample: string]> = [
  ["a style element", /createElement\(\s*["'`]style["'`]\s*\)|<style[\s>]/, 'document.createElement("style")'],
  ["a style attribute string", /setAttribute\(\s*["'`]style["'`]|\bstyle\s*[:=]\s*["'`][^"'`{]*:[^"'`]*["'`]/, 'el.setAttribute("style", s)'],
  ["cssText", /\bcssText\b/, "el.style.cssText = s"],
  ["insertRule", /\binsertRule\b|\baddRule\b/, "sheet.insertRule(r)"],
];

const sources = filesUnder(path.join(root, "src"), /\.tsx?$/);
const built = filesUnder(path.join(root, "dist"), /\.js$/);

describe("isolation rules of FR-042 (AC-039)", () => {
  it("find sources and built modules", () => {
    expect(sources.length).toBeGreaterThan(100);
    expect(built.length).toBeGreaterThan(100);
  });
  it.each(ISOLATION)("hold in every source and built module: %s", (_rule, pattern) => {
    for (const file of [...sources, ...built]) expect(withoutComments(readFileSync(file, "utf8")).match(pattern)?.[0], path.relative(repository, file)).toBeUndefined();
  });
  it.each(ISOLATION)("report a planted sample: %s", (_rule, pattern, sample) => {
    expect(sample).toMatch(pattern);
  });
});

describe("style rules of FR-035 (AC-032)", () => {
  it.each(STYLE)("hold in every source and built module: %s", (_rule, pattern) => {
    for (const file of [...sources, ...built]) expect(withoutComments(readFileSync(file, "utf8")).match(pattern)?.[0], path.relative(repository, file)).toBeUndefined();
  });
  it.each(STYLE)("report a planted sample: %s", (_rule, pattern, sample) => {
    expect(sample).toMatch(pattern);
  });
  it("leave React's style objects alone", () => {
    for (const [, pattern] of STYLE) expect("<div style={{ left: 4 }} />").not.toMatch(pattern);
  });
});

/** The identifiers of Studio's server that no built entry may name (FR-044), generated from Studio's own sources so that a new endpoint or message extends the list. */
export function studioIdentifiers(): { endpoints: string[]; messages: string[] } {
  const server = filesUnder(path.join(repository, "apps", "studio", "src", "server"), /\.ts$/);
  const text = server.map((file) => readFileSync(file, "utf8")).join("\n");
  const endpoints = [...new Set([...text.matchAll(/["'`](\/api\/[a-z][\w/-]*)["'`]/g)].map((match) => match[1] as string))].sort();
  // a single word (`preview`, `snapshot`, `records`) is also the package's own vocabulary and says nothing about the protocol: the hyphenated names identify it
  const messages = [...new Set([...text.matchAll(/type:\s*["']([a-z]+(?:-[a-z]+)+)["']/g)].map((match) => match[1] as string))].sort();
  return { endpoints, messages };
}
const FIXED = ["node-pty", "xterm", "@xterm", "WebSocket"];
const LIBRARIES = ["@codemirror", "@lezer"];
/** Which entries may load the highlighting and editing libraries: the two library entries (D-5). */
const MAY_LOAD_LIBRARIES = new Set(["preview", "source"]);

export function reported(text: string, identifiers: readonly string[]): string[] {
  return identifiers.filter((identifier) => text.includes(identifier));
}

describe("absent identifiers (FR-044, AC-040)", () => {
  const { endpoints, messages } = studioIdentifiers();

  it("are generated from Studio's sources, and there are some", () => {
    expect(endpoints).toEqual(expect.arrayContaining(["/api/channel", "/api/project"]));
    expect(messages.length).toBeGreaterThan(20);
    expect(messages).toEqual(expect.arrayContaining(["dispatch-result", "preview-result", "doc-refused"]));
  });

  it.each(ENTRIES)("are named by nothing of the built %s entry", (entry) => {
    const { files, bare } = closure(entry);
    expect(files.length).toBeGreaterThan(0);
    const text = files.map((file) => withoutComments(readFileSync(file, "utf8"))).join("\n");
    const specifiers = [...bare, ...files.flatMap((file) => specifiersOf(file))];
    expect(reported(text, [...endpoints, ...messages, ...FIXED]), `${entry}: Studio's infrastructure`).toEqual([]);
    const libraries = specifiers.filter((specifier) => LIBRARIES.some((name) => specifier === name || specifier.startsWith(`${name}/`)));
    if (MAY_LOAD_LIBRARIES.has(entry)) return;
    expect(libraries, `${entry}: ${LIBRARIES.join(" and ")}`).toEqual([]);
    expect(reported(text, LIBRARIES), `${entry}: ${LIBRARIES.join(" and ")} named in code`).toEqual([]);
  });

  it("report a planted sample of each kind", () => {
    expect(reported('fetch("/api/channel")', endpoints)).toEqual(["/api/channel"]);
    expect(reported('send({ type: "dispatch-result" })', messages)).toEqual(["dispatch-result"]);
    expect(reported('import "node-pty"; new WebSocket(u); import "@xterm/xterm"', FIXED).sort()).toEqual(["@xterm", "WebSocket", "node-pty", "xterm"]);
    expect(reported('import "@codemirror/view"; import "@lezer/highlight"', LIBRARIES)).toEqual(["@codemirror", "@lezer"]);
  });
});

describe("what each entry loads (AC-040)", () => {
  it.each(COMPONENTS)("%s embeds the marker and writes it to its root element at runtime (FR-043)", (entry) => {
    const text = closure(entry).files.map((file) => readFileSync(file, "utf8")).join("\n");
    expect(text).toContain("rdd-toolkit-presentation-marker");
    expect(text).toContain("data-rdd-presentation");
  });

  it.each([["preview", "source"], ["source", "preview"]] as const)("%s loads nothing of %s and of no other entry's code but the one marker module", (entry, other) => {
    const reached = closure(entry).files.map(within);
    expect(reached.filter((file) => file.startsWith(`${other}/`))).toEqual([]);
    const strangers = reached.filter((file) => !file.startsWith(`${entry}/`) && !file.startsWith("highlighting/") && !file.startsWith("internal/") && file !== "windows/marker.js");
    expect(strangers).toEqual([]);
  });

  it("keeps the lightweight entries free of the heavy ones: none of appearance, snapshot, world, windows and commands reaches preview, source or highlighting", () => {
    for (const entry of ["appearance", "snapshot", "world", "windows", "commands"]) {
      const reached = closure(entry).files.map(within);
      expect(reached.filter((file) => /^(preview|source|highlighting)\//.test(file)), entry).toEqual([]);
    }
  });
});
