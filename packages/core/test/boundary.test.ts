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

  const PORT = path.join("src", "initialization", "project-file-system.ts");
  const MUTATING =
    /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|link|linkSync|truncate|truncateSync|ftruncate|chmod|chown|utimes|futimes|createWriteStream|O_WRONLY|O_RDWR|O_CREAT|O_TRUNC|O_APPEND)\b/;

  it("never writes, deletes, renames or links anything in the filesystem, outside the single project port module", () => {
    for (const { file, code } of sources()) {
      if (file === PORT) continue;
      expect(code, file).not.toMatch(MUTATING);
    }
  });

  it("allows only the project port module (and the two read modules) to import the filesystem", () => {
    const allowed = new Set([path.join("src", "methodology.ts"), path.join("src", "working-directory.ts"), PORT]);
    for (const { file, code } of sources()) {
      if (allowed.has(file)) continue;
      for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?fs(\/|$)/);
    }
  });

  it("lets the project port module mutate only through mkdir, open, link and unlink, exclusively creating", () => {
    const port = sources().find(({ file }) => file === PORT);
    expect(port, "the port module exists").toBeDefined();
    const code = port?.code ?? "";
    // The narrowed rule (approved 2026-12-06): nothing but non-recursive mkdir, exclusive open, link and unlink of run temporaries.
    const FORBIDDEN_IN_PORT =
      /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlinkSync|rename|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|linkSync|truncate|truncateSync|ftruncate|chmod|chown|utimes|futimes|createWriteStream|O_RDWR|O_TRUNC|O_APPEND|recursive)\b/;
    expect(code).not.toMatch(FORBIDDEN_IN_PORT);
    // Every creation is exclusive.
    for (const line of code.split("\n").filter((l) => /\bO_CREAT\b/.test(l))) expect(line).toMatch(/\bO_EXCL\b/);
    // Only these filesystem functions are imported, and the write-capable ones are exactly the allowed four.
    const imported = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']node:fs\/promises["']/g)].flatMap((m) => (m[1] ?? "").split(",").map((n) => n.trim()));
    expect(imported.sort()).toEqual(["link", "lstat", "mkdir", "open", "readdir", "unlink"]);
  });

  it("has no environment, standard input or clock access in the initialization sources", () => {
    for (const { file, code } of sources()) {
      if (!file.startsWith(path.join("src", "initialization") + path.sep)) continue;
      for (const pattern of [/process\s*\.\s*env/, /process\s*\.\s*stdin/, /\bDate\b/]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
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

  it("exports exactly three initialization entry points: the adoption, the initialization and the read-only manifest reading (Stories 004 and 005)", async () => {
    const index = await import("../src/index.js");
    expect(Object.keys(index).filter((name) => /^(adopt|initializ|readProject)/i.test(name)).sort()).toEqual(["adoptProject", "initializeProject", "readProjectManifest"]);
  });

  it("exports exactly one validation entry point (Story 006)", async () => {
    const index = await import("../src/index.js");
    expect(Object.keys(index).filter((name) => /^validat/i.test(name)).sort()).toEqual(["validateProject"]);
  });

  describe("structural validation sources (Story 006, plan PD-6)", () => {
    const validation = (): Array<{ file: string; code: string }> => sources().filter(({ file }) => file.startsWith(path.join("src", "validation") + path.sep));

    it("exist", () => {
      expect(validation().length).toBeGreaterThan(0);
    });

    it("use no mutating port operation and import no filesystem module", () => {
      for (const { file, code } of validation()) {
        expect(code, file).not.toMatch(/\b(makeDirectory|writeTemporary|verifyTemporary|publish|removeTemporary|pendingTemporaries)\b/);
        for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?fs(\/|$)/);
      }
    });

    it("read no environment variable, standard input or clock", () => {
      for (const { file, code } of validation()) {
        for (const pattern of [/process\s*\.\s*env/, /process\s*\.\s*stdin/, /\bDate\b/]) expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    });

    it("name no Knowledge layout entry and do not use the project directory list (the layout is data, FR-009)", () => {
      for (const { file, code } of validation()) {
        // A layout entry is a quoted or path-delimited name; the check id `knowledge-layout` is a label of a check, not an entry.
        for (const pattern of [/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i, /\bISSUES\b/, /RELEASE-BLOCKERS/, /\.md\b/, /PROJECT_DIRECTORIES/]) {
          expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
        }
      }
    });
  });

  it("keeps the manifest reading free of every mutating port operation", () => {
    for (const name of ["project-manifest.ts", "manifest-examination.ts", "entry-examination.ts", "adoption-inspection.ts"]) {
      const module = sources().find(({ file }) => file === path.join("src", "initialization", name));
      expect(module, `src/initialization/${name} exists`).toBeDefined();
      expect(module?.code, name).not.toMatch(/\b(makeDirectory|writeTemporary|verifyTemporary|publish|removeTemporary|pendingTemporaries)\b/);
    }
  });

  it("declares runtime dependencies only on workspace packages", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    for (const name of Object.keys(pkg.dependencies ?? {})) {
      expect(name, "runtime dependency").toMatch(/^@rdd-toolkit\//);
      expect(name).not.toMatch(/\/(cli|studio|sandbox|test-reporter)$/);
    }
  });
});
