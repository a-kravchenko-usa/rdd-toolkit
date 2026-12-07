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

  const ADMISSION = path.join("src", "update", "admission.ts");
  // G-1 (approved 2026-12-06): exactly one declaration, the list of version-control names an update refuses, may
  // contain the `.git` literal. The names are used only to refuse a location and are never passed to the filesystem.
  const VERSION_CONTROL_DECLARATION = /const VERSION_CONTROL_NAMES: ReadonlySet<string> = new Set\(\[[\s\S]*?\]\);/;
  const APPROVED_VERSION_CONTROL_NAMES = [
    ".git", ".gitattributes", ".gitignore", ".gitmodules", ".hg", ".hgignore", ".hgsub", ".hgsubstate", ".hgtags", ".svn", ".bzr", ".bzrignore",
    "cvs", ".cvsignore", "rcs", "sccs", ".jj", ".pijul", ".fslckout", ".fossil-settings",
  ];

  it("has no version-control path logic, except the one declaration of the names an update refuses (G-1)", () => {
    for (const { file, code } of sources()) {
      let checked = code;
      if (file === ADMISSION) {
        const declaration = VERSION_CONTROL_DECLARATION.exec(code);
        expect(declaration, "the declaration of the version-control names exists once").not.toBeNull();
        const literals = [...(declaration?.[0].matchAll(/"([^"]+)"/g) ?? [])].map((m) => m[1]);
        expect(literals).toEqual(APPROVED_VERSION_CONTROL_NAMES);
        expect(code.split("const VERSION_CONTROL_NAMES").length, "declared once").toBe(2);
        checked = code.replace(VERSION_CONTROL_DECLARATION, "");
      }
      expect(checked, file).not.toMatch(/["'`]\.git["'`/]/);
    }
  });

  it("references the list of version-control names only in the admission module (G-1)", () => {
    for (const { file, code } of sources()) {
      if (file !== ADMISSION) expect(code, file).not.toMatch(/\bVERSION_CONTROL_NAMES\b/);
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

  it("lets the project port module mutate only through mkdir, open, link, unlink and, for the update's replacement only, rename; every creation exclusive (G-2, G-3)", () => {
    const port = sources().find(({ file }) => file === PORT);
    expect(port, "the port module exists").toBeDefined();
    const code = port?.code ?? "";
    // The narrowed rule (approved 2026-12-06): nothing but non-recursive mkdir, exclusive open, link and unlink of run
    // temporaries and of the run's own coordination state, and, since Story 007 (G-2), one `rename` inside `replace`.
    const FORBIDDEN_IN_PORT =
      /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlinkSync|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|linkSync|truncate|truncateSync|ftruncate|chmod|fchmod|chown|utimes|futimes|createWriteStream|O_RDWR|O_TRUNC|O_APPEND|recursive)\b/;
    expect(code).not.toMatch(FORBIDDEN_IN_PORT);
    // Every creation is exclusive.
    for (const line of code.split("\n").filter((l) => /\bO_CREAT\b/.test(l))) expect(line).toMatch(/\bO_EXCL\b/);
    // Only these filesystem functions are imported, and the write-capable ones are exactly the allowed five.
    const imported = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']node:fs\/promises["']/g)].flatMap((m) => (m[1] ?? "").split(",").map((n) => n.trim()));
    expect(imported.sort()).toEqual(["link", "lstat", "mkdir", "open", "readdir", "rename", "unlink"]);
    // G-2: exactly one call of `rename`, and it is inside `replace`.
    expect([...code.matchAll(/\brename\s*\(/g)]).toHaveLength(1);
    const replaceStart = code.indexOf("async replace(");
    expect(replaceStart, "the port has `replace`").toBeGreaterThan(-1);
    const replaceEnd = code.indexOf("\n    async ", replaceStart + 1);
    expect(code.slice(replaceStart, replaceEnd).match(/\brename\s*\(/g)).toHaveLength(1);
  });

  it("calls the port's `replace` only from the update's apply module, and its coordination operations only from the update's coordination module (G-2, G-3)", () => {
    const REPLACE_CALL = /\b(fileSystem|port|fs)\s*\.\s*replace\s*\(/;
    const COORDINATION_CALL = /\b(establishCoordination|heldCoordination|releaseCoordination)\b/;
    for (const { file, code } of sources()) {
      if (file === PORT) continue;
      if (file !== path.join("src", "update", "apply.ts")) expect(code, `${file} calls replace`).not.toMatch(REPLACE_CALL);
      if (file !== path.join("src", "update", "coordination.ts")) expect(code, `${file} uses the coordination operations`).not.toMatch(COORDINATION_CALL);
    }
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

  it("exports exactly one update entry point (Story 007, G-4)", async () => {
    const index = await import("../src/index.js");
    expect(Object.keys(index).filter((name) => /^update/i.test(name)).sort()).toEqual(["updateProject"]);
  });

  it("keeps the application's test injection point out of reach of production: no `apply-reached` outside the engine's stand-in type, `updateProject` passes no seam, and the engine defaults to the real application (Story 007)", async () => {
    const index = await import("../src/index.js");
    expect(Object.keys(index)).not.toContain("runUpdate");
    for (const { file, code } of sources()) {
      if (file === path.join("src", "update", "engine.ts")) continue;
      expect(code, file).not.toMatch(/apply-reached|ApplyReached|\bseams\b/);
    }
    const entry = sources().find(({ file }) => file === path.join("src", "update", "index.ts"));
    expect(entry?.code).toMatch(/return runUpdate\(request, createProjectFileSystem\(request\.root\)\);/);
    const engine = sources().find(({ file }) => file === path.join("src", "update", "engine.ts"));
    expect(engine?.code).toMatch(/seams\.apply \?\? applyUpdate/);
    // The only status the stand-in can return exists nowhere in the public result type.
    const types = sources().find(({ file }) => file === path.join("src", "update", "types.ts"));
    expect(types?.code).not.toMatch(/apply-reached/);
  });

  describe("update sources (Story 007, plan G-4)", () => {
    const update = (): Array<{ file: string; code: string }> => sources().filter(({ file }) => file.startsWith(path.join("src", "update") + path.sep));

    it("exist", () => {
      expect(update().length).toBeGreaterThan(0);
    });

    it("read no environment variable, standard input or clock, and import no filesystem module", () => {
      for (const { file, code } of update()) {
        for (const pattern of [/process\s*\.\s*env/, /process\s*\.\s*stdin/, /\bDate\b/]) expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
        for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?fs(\/|$)/);
      }
    });

    it("name no Knowledge layout entry and no methodology document (the locations come from the methodology, never from code)", () => {
      for (const { file, code } of update()) {
        for (const pattern of [/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i, /\bISSUES\b/, /RELEASE-BLOCKERS/, /\.md\b/, /SKILL/, /AGENTS/]) {
          expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
        }
      }
    });

    it("replace files only in the apply module, twice (a file and the manifest), and never delete anything but the run's own temporary files", () => {
      const apply = update().find(({ file }) => file === path.join("src", "update", "apply.ts"));
      expect(apply, "src/update/apply.ts exists").toBeDefined();
      expect([...(apply?.code.matchAll(/\bfileSystem\s*\.\s*replace\s*\(/g) ?? [])]).toHaveLength(2);
      for (const { file, code } of update()) {
        // The only removal the update code can request is a temporary file through its own record; nothing deletes a project path.
        expect(code, file).not.toMatch(/\b(unlink|rm|rmdir|rmSync|remove)\s*\(/);
      }
    });

    it("use no mutating port operation outside the apply and coordination modules", () => {
      for (const { file, code } of update()) {
        if (file === path.join("src", "update", "apply.ts") || file === path.join("src", "update", "coordination.ts")) continue;
        expect(code, file).not.toMatch(/\b(makeDirectory|writeTemporary|verifyTemporary|publish|removeTemporary|pendingTemporaries|establishCoordination|heldCoordination|releaseCoordination)\b/);
        expect(code, file).not.toMatch(/\b(fileSystem|port|fs)\s*\.\s*replace\s*\(/);
      }
    });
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
