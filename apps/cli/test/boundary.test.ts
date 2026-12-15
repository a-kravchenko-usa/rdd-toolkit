import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { builtInCommands } from "../src/commands/index.js";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sources(): Array<{ file: string; code: string }> {
  const dir = path.join(packageRoot, "src");
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => {
      const file = path.join(e.parentPath, e.name);
      const raw = readFileSync(file, "utf8");
      const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
      return { file: path.relative(packageRoot, file), code };
    });
}

function importedModules(code: string): string[] {
  return [...code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)].map((m) => m[1] ?? "");
}

const FORBIDDEN_MODULES = [
  /^(node:)?(http|https|http2|net|dns|dgram|tls|child_process|cluster|readline)(\/|$)/,
  /(^|\/)(simple-git|isomorphic-git|nodegit|dugite)(\/|$)/,
  /sandbox/,
];

describe("CLI boundary (guard)", () => {
  it("finds the CLI sources", () => {
    expect(sources().length).toBeGreaterThan(0);
  });

  it("imports Core only through its public entry point", () => {
    let imports = 0;
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        if (module.includes("rdd-toolkit/core") || /core\/(src|dist)/.test(module)) {
          imports++;
          expect(module, `${file} imports ${module}`).toBe("@rdd-toolkit/core");
        }
        expect(module, `${file} reaches into another package by relative path`).not.toMatch(/\.\.\/.*(packages|apps)\//);
      }
    }
    expect(imports).toBeGreaterThan(0);
  });

  it("imports Agents only through its public entry point, and never the test-only adapter", () => {
    let imports = 0;
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        if (module.includes("rdd-toolkit/agents") || /agents\/(src|dist|test)/.test(module)) {
          imports++;
          expect(module, `${file} imports ${module}`).toBe("@rdd-toolkit/agents");
        }
      }
    }
    expect(imports).toBeGreaterThan(0);
  });

  it("uses no network, child-process, version-control, readline or Sandbox modules", () => {
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        for (const forbidden of FORBIDDEN_MODULES) expect(module, `${file} imports ${module}`).not.toMatch(forbidden);
      }
    }
  });

  it("has no terminal-capability or color behavior and no version-control path logic", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [/\bisTTY\b/, /\\u001b|\\x1b|\\e\[/i, /\bchalk\b|\bkleur\b|\bpicocolors\b/, /["'`]\.git["'`/]/]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("reports only the Toolkit version: it neither imports the methodology package nor mentions its manifest", () => {
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/rdd-toolkit\/methodology|packages\/methodology/);
      expect(code, file).not.toMatch(/manifest\.json|version-ledger/);
    }
  });

  it("writes nothing and creates no project metadata", () => {
    for (const { file, code } of sources()) {
      expect(code, file).not.toMatch(/\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|rm|rmSync|unlink|createWriteStream)\b/);
      expect(code, file).not.toMatch(/["'`]\.rdd["'`/]/);
    }
  });

  it("declares runtime dependencies only on workspace packages", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    for (const name of Object.keys(pkg.dependencies ?? {})) expect(name).toMatch(/^@rdd-toolkit\//);
    expect(Object.keys(pkg.dependencies ?? {})).not.toContain("@rdd-toolkit/sandbox");
  });

  it("ships exactly the adopt, agent, agents, init, studio, update and validate commands (Story v2/002)", () => {
    expect(builtInCommands.map((c) => c.name).sort()).toEqual(["adopt", "agent", "agents", "init", "studio", "update", "validate"]);
  });

  it("declares foregroundService in the studio command only", () => {
    expect(builtInCommands.filter((c) => c.foregroundService === true).map((c) => c.name)).toEqual(["studio"]);
    const declaring = sources().filter(({ code }) => /foregroundService:\s*true/.test(code)).map(({ file }) => path.basename(file));
    expect(declaring).toEqual(["studio.ts"]);
  });

  it("imports Studio only through its public entry point, and only in the studio command files", () => {
    const importers = new Set<string>();
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        if (module.includes("rdd-toolkit/studio") || /studio\/(src|dist|test)/.test(module)) {
          importers.add(path.basename(file));
          expect(module, `${file} imports ${module}`).toBe("@rdd-toolkit/studio");
        }
      }
    }
    expect([...importers].sort()).toEqual(["studio-output.ts", "studio.ts"]);
  });

  it("names no filesystem layout entry and reads no environment variable in the studio command files, and has no process or network of its own (Story v2/002)", () => {
    const studio = sources().filter(({ file }) => /(^|[\\/])studio(-output)?\.ts$/.test(file));
    expect(studio.map(({ file }) => path.basename(file)).sort()).toEqual(["studio-output.ts", "studio.ts"]);
    for (const { file, code } of studio) {
      expect(code, file).not.toMatch(/process\s*\.\s*env/);
      expect(code, file).not.toMatch(/\.rdd|manifest\.json|studio\.lock/);
      expect(code, file).not.toMatch(/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i);
      expect(code, file).not.toMatch(/\b(spawn|exec|execFile|fork|listen|createServer|fetch)\s*\(/);
    }
  });

  it("reads no environment variable in the validate command files, and names no filesystem module, process or layout entry (Story 006, PD-6)", () => {
    const validate = sources().filter(({ file }) => /(^|[\\/])validate(-output)?\.ts$/.test(file));
    expect(validate.map(({ file }) => path.basename(file)).sort()).toEqual(["validate-output.ts", "validate.ts"]);
    for (const { file, code } of validate) {
      expect(code, file).not.toMatch(/process\s*\.\s*env/);
      expect(code, file).not.toMatch(/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i);
      expect(code, file).not.toMatch(/\.rdd|manifest\.json/);
    }
  });

  it("reads no environment variable in the update command files, passes no methodology location or accepted location sets, and names no filesystem module, process or layout entry (Story 007, G-6)", () => {
    const update = sources().filter(({ file }) => /(^|[\\/])update(-output)?\.ts$/.test(file));
    expect(update.map(({ file }) => path.basename(file)).sort()).toEqual(["update-output.ts", "update.ts"]);
    for (const { file, code } of update) {
      expect(code, file).not.toMatch(/process\s*\.\s*env/);
      expect(code, file).not.toMatch(/\bacceptedLocationSets\b/);
      expect(code, file).not.toMatch(/\bmethodology\s*:/);
      expect(code, file).not.toMatch(/["'`/](knowledge|fundamental|ongoing|stories|fixes)["'`/]/i);
      expect(code, file).not.toMatch(/\.rdd|manifest\.json/);
    }
  });

  it("reads no environment variable in the adopt command files (Story 005, PD-2)", () => {
    const adopt = sources().filter(({ file }) => /(^|[\\/])adopt(-output)?\.ts$/.test(file));
    expect(adopt.map(({ file }) => path.basename(file)).sort()).toEqual(["adopt-output.ts", "adopt.ts"]);
    for (const { file, code } of adopt) expect(code, file).not.toMatch(/process\s*\.\s*env/);
  });

  it("never reads standard input", () => {
    for (const { file, code } of sources()) expect(code, file).not.toMatch(/process\s*\.\s*stdin|\bstdin\b/);
  });
});

// Story v2/011 (VC-24; FR-029, AC-033): Studio's Working Tree Review is the only part of the product that runs Git. The CLI, Core and the agent integrations run none.
describe("no version control outside Studio's working tree (guard, Story v2/011)", () => {
  const elsewhere = (directory: string): Array<{ file: string; code: string }> => {
    const root = path.join(packageRoot, "..", "..", directory);
    return readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".ts"))
      .map((entry) => {
        const file = path.join(entry.parentPath, entry.name);
        return { file: path.relative(path.join(packageRoot, "..", ".."), file), code: readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "") };
      });
  };
  const RUNS_GIT = /\b(execFile|execFileSync|spawn|spawnSync|exec|execSync)\s*\(\s*["'`]git\b/;

  it("runs no `git` in the CLI, Core or the agent integrations", () => {
    for (const { file, code } of [...elsewhere("apps/cli/src"), ...elsewhere("packages/core/src"), ...elsewhere("packages/agents/src")]) expect(code, file).not.toMatch(RUNS_GIT);
    expect(RUNS_GIT.test('execFile("git", ["status"])')).toBe(true);
  });
});
