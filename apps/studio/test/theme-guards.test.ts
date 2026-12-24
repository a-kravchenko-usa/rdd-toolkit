import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// Story v3.1/007 (T-8; NFR-1; AGENTS.md section 6, the per-user theme setting): one module touches the setting, and it does to it only what the exception allows.

const server = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "src", "server");
const sources = readdirSync(server, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
  .map((entry) => path.join(entry.parentPath, entry.name))
  .map((file) => ({ name: path.relative(server, file).split(path.sep).join("/"), code: readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "") }));
const file = sources.find((source) => source.name === "theme/file.ts")?.code ?? "";
const imports = (code: string): string[] => [...code.matchAll(/\bfrom "([^"]+)"/g)].map((match) => match[1] ?? "");

describe("the theme setting's guard", () => {
  it("has the file's name in one module, which alone of the theme's modules touches the filesystem", () => {
    expect(sources.filter((source) => /theme\.json|\bTHEME_FILE\b/.test(source.code)).map((source) => source.name)).toEqual(["theme/file.ts"]);
    for (const source of sources.filter((each) => each.name.startsWith("theme/") && each.name !== "theme/file.ts")) {
      expect(imports(source.code).filter((module) => module.startsWith("node:")), source.name).toEqual([]);
    }
    expect([...new Set(imports(file))].sort()).toEqual(["../../shared/theme.js", "node:crypto", "node:fs", "node:path"]);
    expect(sources.filter((source) => /\bwriteThemeFile\b/.test(source.code)).map((source) => source.name).sort()).toEqual(["theme/file.ts", "theme/service.ts"]);
  });

  it("opens without following a link, makes one folder that is private, never overwrites, and removes only its own draft", () => {
    expect([...file.matchAll(/\bopenSync\(([^;]*)\);/g)].map((match) => match[1])).toEqual([
      "path.join(folder, THEME_FILE), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK",
      'draft, "wx", 0o600',
    ]);
    expect([...file.matchAll(/\bmkdirSync\(([^;]*)\);/g)].map((match) => match[1])).toEqual(["folder, { mode: 0o700 }"]);
    expect([...file.matchAll(/\bunlinkSync\(([^)]*)\)/g)].map((match) => match[1])).toEqual(["draft", "draft"]);
    expect([...file.matchAll(/\b(renameSync|linkSync)\(([^)]*)\)/g)].map((match) => `${String(match[1])} ${String(match[2])}`)).toEqual(["linkSync draft, file", "renameSync draft, file"]);
    expect(file).not.toMatch(/\b(writeFileSync|appendFileSync|rmSync|rmdirSync|chmodSync|chownSync|truncateSync|copyFileSync|symlinkSync|readFileSync|readdirSync)\b|recursive/);
  });
});
