import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { methodologyLocation } from "@rdd-toolkit/methodology";
import { inertnessViolation, matchesAutoDiscovery } from "./inert.js";

const toolsRoot = path.resolve(import.meta.dirname, "..");
const repositoryRoot = path.resolve(toolsRoot, "../..");
const thisFile = path.resolve(import.meta.filename);

const SKIPPED = new Set(["node_modules", "dist", ".turbo", ".git"]);

function filesUnder(directory: string, accept: (file: string) => boolean): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => !path.relative(directory, file).split(path.sep).some((segment) => SKIPPED.has(segment)))
    .filter(accept)
    .sort();
}

function withoutComments(raw: string): string {
  return raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
}

function directories(pattern: string): string[] {
  // pattern: "<parent>/*/<child>"
  const [parent, , child] = pattern.split("/") as [string, string, string];
  const root = path.join(repositoryRoot, parent);
  if (!existsSync(root)) return [];
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(root, entry.name, child));
}

const toolSources = filesUnder(path.join(toolsRoot, "src"), (file) => file.endsWith(".ts"));

describe("regeneration and comparison sources (AC-013)", () => {
  it("finds the tool sources", () => {
    expect(toolSources.length).toBeGreaterThan(0);
  });

  it("read no package version, date, environment, child process or version-control data", () => {
    for (const file of toolSources) {
      let code = withoutComments(readFileSync(file, "utf8"));
      // The comparison skips directories named .git while walking a source directory. That is a name
      // in a pruning list, not access to version-control data; no other mention is allowed anywhere.
      if (path.basename(file) === "compare.ts") {
        const pruning = 'const PRUNED = new Set([".git", "node_modules"]);';
        expect(code).toContain(pruning);
        code = code.replace(pruning, "");
      }
      for (const pattern of [
        /package\.json/,
        /npm_package_version/,
        /\bDate\b/,
        /process\s*\.\s*env/,
        /\bchild_process\b/,
        /\b(execSync|execFileSync|spawnSync|execFile|spawn|fork)\s*\(/,
        /["'`]\.git["'`/]/,
        /\b(simple-git|isomorphic-git|nodegit|dugite)\b/,
        /\b(fetch|XMLHttpRequest|WebSocket)\b/,
        /["']node:(http|https|net|dns|tls)["']/,
      ]) {
        expect(code, `${path.relative(repositoryRoot, file)} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("modify files only in regenerate.ts, and there only the manifest and the ledger", () => {
    const writers = ["writeFile", "appendFile", "mkdir", "mkdtemp", "rm", "rmdir", "unlink", "rename", "copyFile", "cp", "symlink", "link", "truncate", "chmod", "createWriteStream"];
    const calls = new RegExp(`\\b(${writers.join("|")})\\s*\\(`);
    for (const file of toolSources) {
      const code = withoutComments(readFileSync(file, "utf8"));
      const imported = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']node:fs(?:\/promises)?["']/g)]
        .flatMap((m) => (m[1] ?? "").split(","))
        .map((name) => name.trim().split(/\s+as\s+/)[0] ?? "");
      if (path.basename(file) === "regenerate.ts") {
        const targets = [...code.matchAll(/(?<!function\s)writeAtomically\(\s*([^,)]+)/g)].map((m) => m[1]?.trim());
        expect(targets.sort()).toEqual(["options.ledgerPath", "options.manifestPath"]);
      } else {
        expect(code, path.relative(repositoryRoot, file)).not.toMatch(calls);
        expect(imported.filter((name) => writers.includes(name)), path.relative(repositoryRoot, file)).toEqual([]);
      }
    }
  });

  it("have no bump, default or increment mode: the version is the caller's option and nothing else", () => {
    const regenerate = withoutComments(readFileSync(path.join(toolsRoot, "src", "regenerate.ts"), "utf8"));
    expect(regenerate).not.toMatch(/\b(bump|increment|default(Version)?|latest)\b/i);
    // The version enters only as the caller's option, by property access or by destructuring `options`.
    expect(regenerate).toMatch(/options\.version|const\s*\{\s*version\s*\}\s*=\s*options\b/);
  });
});

describe("no script, task or gate invokes the tools or writes the distributed copy (AC-015, AC-016)", () => {
  const FORBIDDEN = /methodology-tools|tools\/methodology|\bregenerate\b|packages\/methodology|version-ledger|methodology\/dist/;

  function workspaceManifests(): string[] {
    const root = JSON.parse(readFileSync(path.join(repositoryRoot, "package.json"), "utf8")) as { workspaces: string[] };
    const manifests = [path.join(repositoryRoot, "package.json")];
    for (const workspace of root.workspaces) {
      const parents = workspace.endsWith("/*") ? readdirSync(path.join(repositoryRoot, workspace.slice(0, -2)), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => path.join(workspace.slice(0, -2), e.name)) : [workspace];
      for (const parent of parents) manifests.push(path.join(repositoryRoot, parent, "package.json"));
    }
    return manifests.filter((file) => existsSync(file));
  }

  it("finds the root and every workspace package.json", () => {
    expect(workspaceManifests().length).toBeGreaterThanOrEqual(9);
  });

  it("holds for every npm script of the root and of every workspace", () => {
    for (const manifest of workspaceManifests()) {
      const scripts = (JSON.parse(readFileSync(manifest, "utf8")) as { scripts?: Record<string, string> }).scripts ?? {};
      for (const [name, command] of Object.entries(scripts)) {
        expect(command, `${path.relative(repositoryRoot, manifest)} script ${name}`).not.toMatch(FORBIDDEN);
      }
    }
  });

  it("holds for every Turborepo task", () => {
    expect(readFileSync(path.join(repositoryRoot, "turbo.json"), "utf8")).not.toMatch(FORBIDDEN);
  });
});

describe("the development-copy diagnostic is never run by a gate (AC-015)", () => {
  const allTests = [
    ...directories("apps/*/test"),
    ...directories("packages/*/test"),
    ...directories("tests/*/test"),
    ...directories("tools/*/test"),
  ].flatMap((directory) => filesUnder(directory, (file) => /\.(ts|tsx|js|mjs)$/.test(file)));

  it("is named by no test outside this workspace's comparison and command-line tests", () => {
    const allowed = new Set(["compare.test.ts", "cli.test.ts", "boundary.test.ts"]);
    for (const file of allTests) {
      if (allowed.has(path.basename(file)) && file.startsWith(path.join(toolsRoot, "test"))) continue;
      expect(readFileSync(file, "utf8"), path.relative(repositoryRoot, file)).not.toMatch(/--development-copy|compareWithSource/);
    }
  });

  it("is run by the command-line tests only against an isolated --repository directory", () => {
    const source = readFileSync(path.join(toolsRoot, "test", "cli.test.ts"), "utf8");
    const runs = [...source.matchAll(/\[\s*"verify"\s*,\s*"--development-copy"[^\]]*\]/g)].map((m) => m[0]);
    expect(runs.length).toBeGreaterThan(0);
    for (const args of runs) expect(args, args).toContain('"--repository"');
  });

  it("computes the repository root in run.ts only, and no test uses that default", () => {
    for (const file of [...toolSources, ...allTests]) {
      if (path.basename(file) === "run.ts" || path.resolve(file) === thisFile) continue;
      expect(readFileSync(file, "utf8"), path.relative(repositoryRoot, file)).not.toMatch(/defaultRepositoryRoot/);
    }
  });

  it("is invoked by no npm script or Turborepo task", () => {
    // Covered by the scripts guard above: every script and task is checked against the tool's names.
    expect(readFileSync(path.join(repositoryRoot, "turbo.json"), "utf8")).not.toMatch(/development-copy|verify/);
  });
});

describe("the development copy is never read by runtime code or tests (AC-005)", () => {
  const NAMES = /AGENTS\.md|DEVELOPMENT_METHODOLOGY|TEST_METHODOLOGY|PRODUCT_METHODOLOGY|\.claude\/skills/;

  it("names no development-copy file in any runtime source", () => {
    const sources = [...directories("apps/*/src"), ...directories("packages/*/src")].flatMap((directory) =>
      filesUnder(directory, (file) => /\.(ts|tsx|js|mjs|cjs)$/.test(file)),
    );
    expect(sources.length).toBeGreaterThan(0);
    for (const file of sources) {
      let code = readFileSync(file, "utf8");
      // Story 004, decision D-3 (Product Owner, 2026-12-06): the Claude Code adapter must name exactly two
      // things to install, the skills folder and the pointer's content. Exactly these two declarations are
      // allowed, in this one file; every other mention anywhere stays forbidden.
      if (path.relative(repositoryRoot, file) === path.join("packages", "agents", "src", "claude-code.ts")) {
        for (const declaration of ['const SKILLS_ROOT = ".claude/skills";', 'const POINTER = "@AGENTS.md\\n@DEVELOPMENT_METHODOLOGY.md\\n@PRODUCT_METHODOLOGY.md\\n@TEST_METHODOLOGY.md\\n";']) {
          expect(code, `${declaration} is declared once`).toContain(declaration);
          expect(code.split(declaration).length, declaration).toBe(2);
          code = code.replace(declaration, "");
        }
      }
      expect(code, path.relative(repositoryRoot, file)).not.toMatch(NAMES);
    }
  });

  it("allows the D-3 exception only for the Claude Code adapter", () => {
    const allowed = path.join("packages", "agents", "src", "claude-code.ts");
    const sources = [...directories("apps/*/src"), ...directories("packages/*/src")].flatMap((directory) =>
      filesUnder(directory, (file) => /\.(ts|tsx|js|mjs|cjs)$/.test(file)),
    );
    const naming = sources.filter((file) => NAMES.test(readFileSync(file, "utf8"))).map((file) => path.relative(repositoryRoot, file));
    expect(naming).toEqual(naming.filter((file) => file === allowed));
  });

  it("holds for no test that both computes a repository-root path and names a development-copy file (heuristic)", () => {
    const COMPUTES_ROOT = [
      /\.\.[\\/]\.\.[\\/]\.\./,
      /["'`]\.\.["'`]\s*,\s*["'`]\.\.["'`]\s*,\s*["'`]\.\.["'`]/,
      /\b(repoRoot|repositoryRoot|projectRoot|gitRoot|workspaceRoot)\b/i,
      /process\s*\.\s*cwd\s*\(\)/,
      /rev-parse/,
    ];
    const tests = [
      ...directories("apps/*/test"),
      ...directories("packages/*/test"),
      ...directories("tests/*/test"),
      ...directories("tools/*/test"),
    ].flatMap((directory) => filesUnder(directory, (file) => /\.(ts|tsx|js|mjs)$/.test(file)));
    expect(tests.length).toBeGreaterThan(20);
    for (const file of tests) {
      if (path.resolve(file) === thisFile) continue;
      const code = withoutComments(readFileSync(file, "utf8"));
      if (!NAMES.test(code)) continue;
      for (const pattern of COMPUTES_ROOT) {
        expect(code, `${path.relative(repositoryRoot, file)} names a development-copy file and matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });
});

describe("inert storage of the distributed resources (AC-005)", () => {
  it("recognizes the auto-discovery patterns (the check itself works)", () => {
    for (const name of ["AGENTS.md", "CLAUDE.md", "dir/SKILL.md", ".cursorrules", "x/.claude/y", ".github/copilot-instructions.md", "rules/a.mdc"]) {
      expect(matchesAutoDiscovery(name), name).toBe(true);
    }
    expect(inertnessViolation("AGENTS.md")).toBeDefined();
    expect(inertnessViolation("_claude/skills/x/SKILL.md.resource")).toBeUndefined();
  });

  it("holds for every stored file of the distributed copy", () => {
    const root = methodologyLocation.resourceRoot;
    const stored = filesUnder(root, () => true).filter((file) => path.basename(file) !== ".DS_Store");
    for (const file of stored) {
      const relative = path.relative(root, file).split(path.sep).join("/");
      expect(inertnessViolation(relative), relative).toBeUndefined();
    }
  });
});

describe("line endings are protected from version control conversion (portability)", () => {
  it("marks the resources, the manifest and the ledger -text in .gitattributes", () => {
    const lines = readFileSync(path.join(repositoryRoot, ".gitattributes"), "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.startsWith("#"));
    for (const target of ["packages/methodology/resources/**", "packages/methodology/manifest.json", "packages/methodology/version-ledger.json"]) {
      expect(lines.some((line) => line.split(/\s+/)[0] === target && line.split(/\s+/).includes("-text")), target).toBe(true);
    }
  });
});
