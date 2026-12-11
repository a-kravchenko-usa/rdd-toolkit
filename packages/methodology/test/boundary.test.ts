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
        if (module.startsWith("./") || module.startsWith("../")) {
          // The package's own modules only: the resolved path must stay inside src/.
          const target = path.resolve(packageRoot, path.dirname(file), module);
          const inside = path.relative(path.join(packageRoot, "src"), target);
          expect(inside.startsWith("..") || path.isAbsolute(inside), `${file} imports ${module} outside src/`).toBe(false);
          continue;
        }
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

  it("keeps the structural rule sets as pure literal data (no import, function, arrow, template literal or computed value)", () => {
    const rules = sources().find((s) => s.file === path.join("src", "structure", "rule-sets.ts"));
    expect(rules, "src/structure/rule-sets.ts exists").toBeDefined();
    const code = rules?.code ?? "";
    for (const pattern of [
      /\bimport\b/,
      /\brequire\b/,
      /\bfunction\b/,
      /=>/,
      /`/,
      /\bnew\b/,
      /\bclass\b/,
      /\[\s*["'`A-Za-z_$][^\]]*\]\s*:/,
      /\.\.\./,
      /\bprocess\b/,
      /\(/,
    ]) {
      expect(code, `rule-sets.ts matches ${pattern}`).not.toMatch(pattern);
    }
    // Everything that is exported is the one catalog.
    expect([...code.matchAll(/\bexport\s+(\w+)\s+(\w+)/g)].map((m) => `${m[1]} ${m[2]}`)).toEqual(["const STRUCTURE_RULE_SETS"]);
  });

  it("keeps the record contract sets as pure literal data (no import, function, arrow, template literal or computed value)", () => {
    const contracts = sources().find((s) => s.file === path.join("src", "records", "contracts.ts"));
    expect(contracts, "src/records/contracts.ts exists").toBeDefined();
    const code = contracts?.code ?? "";
    for (const pattern of [
      /\bimport\b/,
      /\brequire\b/,
      /\bfunction\b/,
      /=>/,
      /`/,
      /\bnew\b/,
      /\bclass\b/,
      /\[\s*["'`A-Za-z_$][^\]]*\]\s*:/,
      /\.\.\./,
      /\bprocess\b/,
      /\(/,
    ]) {
      expect(code, `contracts.ts matches ${pattern}`).not.toMatch(pattern);
    }
    // Everything that is exported is the one catalog.
    expect([...code.matchAll(/\bexport\s+(\w+)\s+(\w+)/g)].map((m) => `${m[1]} ${m[2]}`)).toEqual(["const RECORD_CONTRACT_SETS"]);
  });

  it("keeps the accepted update location sets as pure literal data: one list of digests and nothing else (G-5)", () => {
    const accepted = sources().find((s) => s.file === path.join("src", "update", "accepted-locations.ts"));
    expect(accepted, "src/update/accepted-locations.ts exists").toBeDefined();
    const code = accepted?.code ?? "";
    for (const pattern of [/\bimport\b/, /\brequire\b/, /\bfunction\b/, /=>/, /`/, /\bnew\b/, /\bclass\b/, /\.\.\./, /\bprocess\b/, /\(/, /\[\s*[A-Za-z_$]/]) {
      expect(code, `accepted-locations.ts matches ${pattern}`).not.toMatch(pattern);
    }
    expect([...code.matchAll(/\bexport\s+(\w+)\s+(\w+)/g)].map((m) => `${m[1]} ${m[2]}`)).toEqual(["const ACCEPTED_UPDATE_LOCATION_SETS"]);
    // Only digests: every string literal is 64 lowercase hexadecimal characters.
    const literals = [...code.matchAll(/"([^"]*)"/g)].map((m) => m[1] ?? "");
    expect(literals.length).toBeGreaterThan(0);
    for (const literal of literals) expect(literal).toMatch(/^[0-9a-f]{64}$/);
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
