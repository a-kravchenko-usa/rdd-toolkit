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
  const DOCUMENTS = path.join("src", "documents", "access.ts");
  // Story v2.2/004: the Linux counterpart of the open flag and of the recursive watch. Read-only: it names no operation that writes.
  const LINUX_MODULE = path.join("src", "initialization", "linux-file-system.ts");
  const MUTATING =
    /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|link|linkSync|truncate|truncateSync|ftruncate|chmod|chown|utimes|futimes|createWriteStream|O_WRONLY|O_RDWR|O_CREAT|O_TRUNC|O_APPEND)\b/;

  it("never writes, deletes, renames or links anything in the filesystem, outside the project port module and the document access module (Story v2/005)", () => {
    for (const { file, code } of sources()) {
      if (file === PORT || file === DOCUMENTS) continue;
      // The Linux module's messages say "link"; only its code is checked here, and a stricter rule follows.
      expect(file === LINUX_MODULE ? code.replace(/"[^"\n]*"|`[^`\n]*`/g, '""') : code, file).not.toMatch(MUTATING);
    }
  });

  it("keeps the Linux module read-only: it imports only node:fs and node:path, opens only for reading, and calls `watch` once (Story v2.2/004)", () => {
    const linux = sources().find(({ file }) => file === LINUX_MODULE);
    expect(linux, "the Linux module exists").toBeDefined();
    const code = (linux?.code ?? "").replace(/"[^"\n]*"/g, '""');
    expect(importedModules(linux?.code ?? "").sort()).toEqual(["node:fs", "node:fs", "node:path"]);
    expect(code).not.toMatch(/\b(O_WRONLY|O_RDWR|O_CREAT|O_TRUNC|O_APPEND|writeFile\w*|unlink\w*|rename\w*|mkdir\w*|chmod\w*|symlink\w*|link\w*|rm\w*)\b/);
    expect([...code.matchAll(/\bfs\.watch\(/g)]).toHaveLength(1);
  });

  it("allows only the project port module (and the two read modules) to import the filesystem", () => {
    const allowed = new Set([path.join("src", "methodology.ts"), path.join("src", "working-directory.ts"), PORT, DOCUMENTS, LINUX_MODULE]);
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
    // Story v2/003: the one allowed use of `recursive` is the root watch below; it stays forbidden everywhere else (a recursive mkdir or rm).
    const RECURSIVE_WATCH = "watch(root, { recursive: true, persistent: false }";
    expect(code.split(RECURSIVE_WATCH), "the recursive watch is called once, by watchRoot").toHaveLength(2);
    const FORBIDDEN_IN_PORT =
      /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlinkSync|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|linkSync|truncate|truncateSync|ftruncate|chmod|fchmod|chown|utimes|futimes|createWriteStream|O_RDWR|O_TRUNC|O_APPEND|recursive)\b/;
    expect(code.replace(RECURSIVE_WATCH, "")).not.toMatch(FORBIDDEN_IN_PORT);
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
      if (file === PORT || file === DOCUMENTS) continue;
      if (file !== path.join("src", "update", "apply.ts")) expect(code, `${file} calls replace`).not.toMatch(REPLACE_CALL);
      if (file !== path.join("src", "update", "coordination.ts")) expect(code, `${file} uses the coordination operations`).not.toMatch(COORDINATION_CALL);
    }
  });


  describe("document access (Story v2/005, plan §2.1, SG-1 to SG-4)", () => {
    const access = (): string => sources().find(({ file }) => file === DOCUMENTS)?.code ?? "";

    it("exists, and is the ONLY source in Core that changes the working directory", () => {
      expect(access().length).toBeGreaterThan(1000);
      for (const { file, code } of sources()) {
        if (file === DOCUMENTS) continue;
        expect(code, `${file} changes the working directory`).not.toMatch(/process\s*\.\s*(chdir|fchdir)/);
      }
      // Entry, the two forms of the return, the hold and the release: five call sites, and no other.
      expect([...access().matchAll(/process\s*\.\s*chdir\s*\(/g)]).toHaveLength(5);
    });

    it("keeps every anchored section synchronous: no `await`, `async` or promise inside the helper, and no callback of an anchored call is async", () => {
      const code = access();
      const start = code.indexOf("const anchored = <T>(");
      const end = code.indexOf("const closeQuietly");
      expect(start).toBeGreaterThan(-1);
      expect(end).toBeGreaterThan(start);
      expect(code.slice(start, end)).not.toMatch(/\b(await|async|Promise|setTimeout|setImmediate|queueMicrotask)\b/);
      expect(code, "an anchored callback is async").not.toMatch(/\banchored\s*(<[^>]*>)?\(\s*[^,()]+,\s*async\b/);
      // The section's bodies call out only to filesystem functions of this module's own imports, never to the port or the seams' async paths.
      expect(code.slice(start, end)).not.toMatch(/\bimport\s*\(/);
    });

    it("mutates only through exclusive creation, one `fchmod` on its own temporary, one `rename` of two single names, and the removal of its own temporary; never `link`, `symlink`, `truncate`, `writeFile` or a recursive operation", () => {
      const code = access();
      expect(code).not.toMatch(/\b(linkSync|link|symlink|symlinkSync|truncate|truncateSync|ftruncate|ftruncateSync|writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|mkdtemp|rm|rmSync|rmdir|rmdirSync|copyFile|copyFileSync|cp|cpSync|chmod|chmodSync|chown|utimes|futimes|createWriteStream|recursive|O_RDWR|O_TRUNC|O_APPEND)\b/);
      expect([...code.matchAll(/\brenameSync\s*\(/g)], "one rename").toHaveLength(1);
      expect([...code.matchAll(/\bfchmodSync\s*\(/g)], "one fchmod").toHaveLength(1);
      expect([...code.matchAll(/\bunlinkSync\s*\(/g)], "unlink: the removal of an own temporary, and the removal of one just created").toHaveLength(2);
      for (const line of code.split("\n").filter((l) => /\bO_CREAT\b/.test(l))) expect(line).toMatch(/\bO_EXCL\b/);
      expect(code, "the rename is single-named: both arguments are plain identifiers").toMatch(/renameSync\(prepared\.name, documentName\)/);
    });

    it("declares the save temporary's name once, and the write operations are called by no other source of Core", () => {
      expect(access().split("DOCUMENT_TEMPORARY_NAME = ")).toHaveLength(2);
      for (const { file, code } of sources()) {
        if (file === DOCUMENTS || file === path.join("src", "index.ts")) continue;
        expect(code, `${file} calls the document write operations`).not.toMatch(/\.(replaceIfUnchanged|createIfAbsent)\s*\(/);
      }
    });

    it("reads no environment variable, standard input, clock or terminal, and imports no network or child-process module", () => {
      for (const pattern of [/process\s*\.\s*env/, /process\s*\.\s*stdin/, /\bDate\b/, /\bconsole\./, /process\s*\.\s*exit/]) expect(access()).not.toMatch(pattern);
      for (const module of importedModules(access())) for (const forbidden of FORBIDDEN_MODULES) expect(module).not.toMatch(forbidden);
    });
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
    expect(Object.keys(index).filter((name) => /^(adopt|initializ|readProject)/i.test(name)).sort()).toEqual(["adoptProject", "initializeProject", "readProjectManifest", "readProjectRecords"]);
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

  describe("observation sources (Story v2/003, plan §4.2)", () => {
    const observation = (): Array<{ file: string; code: string }> => sources().filter(({ file }) => file.startsWith(path.join("src", "observation") + path.sep));

    it("exist", () => {
      expect(observation().length).toBeGreaterThan(0);
    });

    it("import no filesystem module, use no mutating or watching port operation outside the entry point, and never open a file", () => {
      for (const { file, code } of observation()) {
        for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?(fs|os|child_process)(\/|$)/);
        expect(code, file).not.toMatch(/\b(makeDirectory|writeTemporary|verifyTemporary|publish|removeTemporary|pendingTemporaries|establishCoordination|heldCoordination|releaseCoordination|replace|readPrefix|digest|inspect|inspectMetadata|listNames)\b/);
        if (file !== path.join("src", "observation", "index.ts") && file !== path.join("src", "observation", "types.ts")) expect(code, file).not.toMatch(/\bwatchRoot\b/);
      }
    });

    it("read no environment variable, standard input, clock or platform", () => {
      for (const { file, code } of observation()) {
        for (const pattern of [/process\s*\.\s*env/, /process\s*\.\s*stdin/, /process\s*\.\s*platform/, /\bDate\b/, /\bperformance\b/]) expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    });

    it("name no Knowledge layout entry and no methodology document (the areas are the caller's input, BR-3)", () => {
      for (const { file, code } of observation()) {
        for (const pattern of [/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i, /\bISSUES\b/, /RELEASE-BLOCKERS/, /\.md\b/, /SKILL/, /AGENTS/, /manifest/i]) {
          expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
        }
      }
    });

    it("exports exactly one observation entry point", async () => {
      const index = await import("../src/index.js");
      expect(Object.keys(index).filter((name) => /observation/i.test(name)).sort()).toEqual(["DEFAULT_OBSERVATION_LIMITS", "openProjectObservation"]);
      const entry = observation().find(({ file }) => file === path.join("src", "observation", "index.ts"));
      expect([...(entry?.code.matchAll(/export\s+(?:async\s+)?(?:function|const|class)\s+(\w+)/g) ?? [])].map((m) => m[1])).toEqual(["openProjectObservation"]);
    });
  });

  it("lets the filesystem port import `watch` from the plain filesystem module only for the root watch (Story v2/003)", () => {
    const port = sources().find(({ file }) => file === PORT);
    expect([...(port?.code.matchAll(/\bwatch\(root,/g) ?? [])]).toHaveLength(1);
    expect(port?.code).toMatch(/import\s*\{\s*closeSync,\s*constants,\s*fstatSync,\s*watch\s*\}\s*from\s*["']node:fs["']/);
    for (const { file, code } of sources()) {
      if (file !== PORT) expect(code, file).not.toMatch(/\bwatch\(\s*\w+,/);
    }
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

  describe("record reader sources (Story v2/006, plan §5.2)", () => {
    const records = (): Array<{ file: string; code: string }> => sources().filter(({ file }) => file.startsWith(path.join("src", "records") + path.sep));

    it("exist", () => {
      expect(records().map(({ file }) => path.basename(file)).sort()).toEqual(expect.arrayContaining(["documents.ts", "markdown.ts", "values.ts"]));
    });

    const PROJECT_READER = path.join("src", "records", "project.ts");
    // v3/005: the file-level reader is split in two, the reading over a port (`read.ts`) and its filesystem binding (`project.ts`).
    const READER_FILES = new Set([PROJECT_READER, path.join("src", "records", "read.ts")]);
    // The pure modules import only the methodology package and each other; only the file-level reader reaches the existing port.
    const PORT_IMPORTS = new Set(["../initialization/entry-examination.js", "../initialization/project-file-system.js", "../validation/manifest.js"]);

    it("import no filesystem module and nothing but the methodology package and their own modules; only the file-level reader (project.ts, read.ts) adds the project port and the manifest reading", () => {
      for (const { file, code } of records()) {
        for (const module of importedModules(code)) {
          const own = /^(\.\/[a-z-]+\.js|@rdd-toolkit\/methodology)$/.test(module);
          expect(own || (READER_FILES.has(file) && PORT_IMPORTS.has(module)), `${file} imports ${module}`).toBe(true);
        }
      }
    });

    it("keep the pure modules independent of the file-level reader (nothing imports project.ts or read.ts inside src/records, but the reader itself)", () => {
      for (const { file, code } of records()) {
        if (READER_FILES.has(file)) continue;
        for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/(^|\/)(project|read)\.js$/);
      }
    });

    it("lets only the validation engine and the public entry import the file-level reader (single caller, AC-029)", () => {
      const ALLOWED = new Set([path.join("src", "validation", "engine.ts"), path.join("src", "index.ts")]);
      const reaches = (file: string, module: string): boolean => {
        if (!module.startsWith(".")) return false;
        return path.normalize(path.join(path.dirname(file), module)) === path.join("src", "records", "project.js");
      };
      const importers = sources()
        .filter(({ file, code }) => importedModules(code).some((module) => reaches(file, module)))
        .map(({ file }) => file)
        .sort();
      expect(importers.every((file) => ALLOWED.has(file)), `importers: ${importers.join(", ")}`).toBe(true);
      expect(importers).toContain(path.join("src", "index.ts"));
    });

    it("read no environment, standard input, clock, locale or random value (the same bytes always give the same result)", () => {
      for (const { file, code } of records()) {
        for (const pattern of [/process\s*\.\s*(env|stdin|cwd)/, /\bDate\b/, /\bIntl\b/, /toLocale\w*/, /localeCompare/, /Math\s*\.\s*random/, /\bperformance\b/, /\bcrypto\b/]) {
          expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
        }
      }
    });

    it("use no mutating port operation", () => {
      for (const { file, code } of records()) {
        expect(code, file).not.toMatch(MUTATING);
        expect(code, file).not.toMatch(/\b(makeDirectory|writeTemporary|verifyTemporary|publish|removeTemporary|pendingTemporaries)\b/);
      }
    });

    it("name no Knowledge layout entry and no methodology document (every name comes from the contract data)", () => {
      for (const { file, code } of records()) {
        for (const pattern of [/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i, /\bISSUES\b/, /RELEASE-BLOCKERS/, /\.md\b/, /SKILL/, /AGENTS/]) {
          expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
        }
      }
    });

    it("carry no approving, closing, resolving, withdrawing, releasing, hiding or blocking field in a public result type", () => {
      for (const { file, code } of records()) {
        expect(code, file).not.toMatch(/\b(approve|approved|resolve|resolved|withdraw|withdrawn|release|hide|hidden|block|blocked|decision)\b\s*[?]?:/i);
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
