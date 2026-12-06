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
  return [...code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");
}

const ALLOWED_MODULES = new Set(["node:path", "node:url", "node:crypto"]);

describe("methodology package boundary (guard)", () => {
  it("finds the package sources", () => {
    expect(sources().length).toBeGreaterThan(0);
  });

  it("imports only node:path, node:url, node:crypto and its own modules", () => {
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        if (module.startsWith("./")) continue;
        expect(ALLOWED_MODULES.has(module), `${file} imports ${module}`).toBe(true);
      }
    }
  });

  it("has no filesystem, network, child-process or version-control access", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [
        /\bnode:fs\b/,
        /["']fs(\/promises)?["']/,
        /\b(readFile|readFileSync|writeFile|readdir|createReadStream|openSync)\b/,
        /\b(fetch|XMLHttpRequest|WebSocket)\b/,
        /\bchild_process\b/,
        /["'`]\.git["'`/]/,
      ]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("only hashes bytes: no decoding, evaluation or interpolation of resource content", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [/\bTextDecoder\b/, /\beval\s*\(/, /\bnew\s+Function\b/, /\bBuffer\b/, /\bvm\b/]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("names no methodology file and no development-copy location", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [/AGENTS\.md/, /_METHODOLOGY/, /\.claude/, /\bSKILL\.md/, /knowledge\//]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("reads no package version, date or environment (the version comes only from the manifest)", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [/package\.json/, /\bDate\b/, /process\s*\.\s*env/, /npm_package_version/]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("declares no runtime dependencies", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(Object.keys(pkg.dependencies ?? {})).toEqual([]);
  });

  it("lists only dist, resources and the manifest for packing, never the version ledger", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { files?: string[] };
    expect(pkg.files).toEqual(["dist", "resources", "manifest.json"]);
  });
});
