import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3.1/007 (T-8; NFR-1), and since v3.2/002 (plan 5.1; NFR-2) for both words; AGENTS.md section 6, the per-user theme and presentation settings: one module touches the two files, and it does to
// them only what the exception allows.

const server = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "server");
const sources = readdirSync(server, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
  .map((entry) => path.join(entry.parentPath, entry.name))
  .map((file) => ({ name: path.relative(server, file).split(path.sep).join("/"), code: readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "") }));
const codeOf = (name: string): string => sources.find((source) => source.name === name)?.code ?? "";
const file = codeOf("settings/word-file.ts");
const imports = (code: string): string[] => [...code.matchAll(/\bfrom "([^"]+)"/g)].map((match) => match[1] ?? "");

describe("the guard of the user's two settings", () => {
  it.each([["theme", "writeThemeFile"], ["mode", "writeModeFile"]])("has the name of the %s's file in one module, and no module of it touches the filesystem itself", (name, write) => {
    expect(sources.filter((source) => new RegExp(`${name}\\.json|\\b${name.toUpperCase()}_FILE\\b`).test(source.code)).map((source) => source.name)).toEqual([`${name}/file.ts`]);
    for (const source of sources.filter((each) => each.name.startsWith(`${name}/`))) {
      expect(imports(source.code).filter((module) => module.startsWith("node:")), source.name).toEqual([]);
    }
    expect([...new Set(imports(codeOf(`${name}/file.ts`)))].sort()).toEqual([`../../shared/${name}.js`, "../settings/word-file.js"]);
    expect(sources.filter((source) => new RegExp(`\\b${write}\\b`).test(source.code)).map((source) => source.name).sort()).toEqual([`${name}/file.ts`, `${name}/service.ts`]);
  });

  it("has one module that touches the filesystem, used by these two alone: there is no third setting", () => {
    expect([...new Set(imports(file))].sort()).toEqual(["node:crypto", "node:fs", "node:path"]);
    expect(sources.filter((source) => imports(source.code).some((module) => module.endsWith("/word-file.js"))).map((source) => source.name).sort()).toEqual(["mode/file.ts", "theme/file.ts"]);
    expect(sources.filter((source) => source.name.startsWith("settings/")).map((source) => source.name)).toEqual(["settings/word-file.ts"]);
  });

  it("looks at the mode only for a page that is served, and has no clock for it (FR-060)", () => {
    expect(codeOf("mode/service.ts")).not.toMatch(/\b(setInterval|setTimeout|watch|broadcast)\b/);
    expect(codeOf("run.ts").match(/\bmode\.\w+/g)).toEqual(["mode.current"]);
  });

  it("opens without following a link, makes one folder that is private, never overwrites, and removes only its own draft", () => {
    expect([...file.matchAll(/\bopenSync\(([^;]*)\);/g)].map((match) => match[1])).toEqual([
      "path.join(folder, setting.file), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK",
      'draft, "wx", 0o600',
    ]);
    expect([...file.matchAll(/\bmkdirSync\(([^;]*)\);/g)].map((match) => match[1])).toEqual(["folder, { mode: 0o700 }"]);
    expect([...file.matchAll(/\bunlinkSync\(([^)]*)\)/g)].map((match) => match[1])).toEqual(["draft", "draft"]);
    expect([...file.matchAll(/\b(renameSync|linkSync)\(([^)]*)\)/g)].map((match) => `${String(match[1])} ${String(match[2])}`)).toEqual(["linkSync draft, file", "renameSync draft, file"]);
    expect(file).not.toMatch(/\b(writeFileSync|appendFileSync|rmSync|rmdirSync|chmodSync|chownSync|truncateSync|copyFileSync|symlinkSync|readFileSync|readdirSync)\b|recursive/);
  });
});
