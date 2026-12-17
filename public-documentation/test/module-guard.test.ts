import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { workspace } from "./support/load.js";

// GT-D3 (Story v3/004, plan §6.2, FR-020, PL-3): the package code imports only the three parser packages and its own
// modules, and declares them exactly.

const sources = readdirSync(path.join(workspace, "src")).filter((file) => file.endsWith(".ts"));
const specifiers = (text: string) => [...text.matchAll(/\b(?:import|export)\b[^"';]*?\bfrom\s*["']([^"']+)["']|\bimport\s*\(\s*["']([^"']+)["']\s*\)|\bimport\s+["']([^"']+)["']/g)].map((m) => m[1] ?? m[2] ?? m[3]!);

describe("module purity and exact dependencies (GT-D3)", () => {
  it("src imports only unified, remark-parse, remark-gfm and relative modules", () => {
    expect(sources.length).toBeGreaterThanOrEqual(6);
    for (const file of sources) {
      const text = readFileSync(path.join(workspace, "src", file), "utf8");
      for (const specifier of specifiers(text)) {
        expect(specifier.startsWith("./") || ["unified", "remark-parse", "remark-gfm"].includes(specifier), `${file}: ${specifier}`).toBe(true);
      }
      const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(code, file).not.toMatch(/\bprocess\.|\brequire\(|\bfetch\(|\bglobalThis\b/);
    }
  });

  it("the specifier scan sees every import form", () => {
    expect(specifiers(`import a from "node:fs";\nexport { b } from "./b.js";\nconst c = import("x");\nimport "y";`)).toEqual(["node:fs", "./b.js", "x", "y"]);
  });

  it("declares exactly the three parser packages, at exact versions, and no other runtime dependency", () => {
    const pkg = JSON.parse(readFileSync(path.join(workspace, "package.json"), "utf8")) as Record<string, unknown>;
    expect(pkg["dependencies"]).toEqual({ "remark-gfm": "4.0.1", "remark-parse": "11.0.0", unified: "11.0.5" });
    expect(pkg["peerDependencies"]).toBeUndefined();
    expect(pkg["optionalDependencies"]).toBeUndefined();
    expect(pkg["bundleDependencies"] ?? pkg["bundledDependencies"]).toBeUndefined();
  });
});
