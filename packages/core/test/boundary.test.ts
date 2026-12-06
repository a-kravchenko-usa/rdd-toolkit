import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sources(): Array<{ file: string; code: string }> {
  const dir = path.join(packageRoot, "src");
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => {
      const file = path.join(e.parentPath, e.name);
      const raw = readFileSync(file, "utf8");
      // Comments may mention forbidden things in order to forbid them.
      const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
      return { file: path.relative(packageRoot, file), code };
    });
}

function importedModules(code: string): string[] {
  const found: string[] = [];
  for (const m of code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)) found.push(m[1] ?? "");
  return found;
}

const FORBIDDEN_MODULES = [
  /^node:(http|https|http2|net|dns|dgram|tls|child_process|cluster|readline)(\/|$)/,
  /^(http|https|http2|net|dns|dgram|tls|child_process|cluster|readline)(\/|$)/,
  /(^|\/)(simple-git|isomorphic-git|nodegit|dugite)(\/|$)/,
  /^@rdd-toolkit\/(cli|studio|sandbox|test-reporter)(\/|$)/,
];

describe("Core boundary (guard)", () => {
  it("finds the Core sources", () => {
    expect(sources().length).toBeGreaterThan(0);
  });

  it("has no terminal output, process termination or argument parsing", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [/\bconsole\./, /process\s*\.\s*exit/, /process\s*\.\s*(stdout|stderr|stdin)/, /\bparseArgs\b/, /process\s*\.\s*argv/, /\bisTTY\b/]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("imports no network, child-process, version-control, readline or CLI/Studio/Sandbox modules", () => {
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        for (const forbidden of FORBIDDEN_MODULES) {
          expect(module, `${file} imports ${module}`).not.toMatch(forbidden);
        }
      }
    }
  });

  it("has no version-control path logic", () => {
    for (const { file, code } of sources()) {
      expect(code, file).not.toMatch(/["'`]\.git["'`/]/);
    }
  });

  it("never writes, deletes, renames or links anything in the filesystem", () => {
    const mutating =
      /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|link|linkSync|truncate|truncateSync|ftruncate|chmod|chown|utimes|futimes|createWriteStream|O_WRONLY|O_RDWR|O_CREAT|O_TRUNC|O_APPEND)\b/;
    for (const { file, code } of sources()) expect(code, file).not.toMatch(mutating);
  });

  it("keeps the methodology module free of content decoding, evaluation and package-version reading", () => {
    const module = sources().find(({ file }) => file === path.join("src", "methodology.ts"));
    expect(module, "src/methodology.ts exists").toBeDefined();
    for (const pattern of [/\bTextDecoder\b/, /\.toString\s*\(/, /\beval\s*\(/, /\bnew\s+Function\b/, /\bString\s*\.\s*fromCharCode\b/, /package\.json/, /\bDate\b/, /process\s*\.\s*env/]) {
      expect(module?.code, `src/methodology.ts matches ${pattern}`).not.toMatch(pattern);
    }
  });

  it("exports exactly three methodology functions, all of them reads", async () => {
    const index = await import("../src/index.js");
    expect(Object.keys(index).filter((name) => /methodolog/i.test(name)).sort()).toEqual([
      "getMethodologyVersion",
      "listMethodologyResources",
      "readMethodologyResource",
    ]);
    const module = sources().find(({ file }) => file === path.join("src", "methodology.ts"));
    const declared = [...(module?.code.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+(\w+)/g) ?? [])].map((m) => m[1]).sort();
    expect(declared).toEqual(["getMethodologyVersion", "listMethodologyResources", "readMethodologyResource"]);
  });

  it("declares runtime dependencies only on workspace packages", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    for (const name of Object.keys(pkg.dependencies ?? {})) {
      expect(name, "runtime dependency").toMatch(/^@rdd-toolkit\//);
      expect(name).not.toMatch(/\/(cli|studio|sandbox|test-reporter)$/);
    }
  });
});
