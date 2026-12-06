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

describe("schemas package boundary (guard)", () => {
  it("finds the package sources", () => {
    expect(sources().length).toBeGreaterThan(0);
  });

  it("imports only its own modules and @rdd-toolkit/methodology", () => {
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        if (module.startsWith("./")) continue;
        expect(module, `${file} imports ${module}`).toBe("@rdd-toolkit/methodology");
      }
    }
  });

  it("has no filesystem, process, clock, network, child-process or version-control access", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [
        /\bnode:/,
        /["']fs(\/promises)?["']/,
        /\bprocess\b/,
        /\bDate\b/,
        /\bMath\s*\.\s*random\b/,
        /\b(fetch|XMLHttpRequest|WebSocket)\b/,
        /\bchild_process\b/,
        /["'`]\.git["'`/]/,
      ]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("declares runtime dependencies only on @rdd-toolkit/methodology", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(Object.keys(pkg.dependencies ?? {})).toEqual(["@rdd-toolkit/methodology"]);
  });
});
