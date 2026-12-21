import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const toolRoot = path.resolve(import.meta.dirname, "..");
const thisFile = path.resolve(import.meta.filename);
const SKIPPED = new Set(["node_modules", "dist", ".turbo"]);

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

const allSources = filesUnder(path.join(toolRoot, "src"), (file) => /\.(ts|mjs|js)$/.test(file));
/** The verification and assembly sources: everything except the installed-package harness (which has its own rules below). */
const sources = allSources.filter((file) => !file.includes(`${path.sep}harness${path.sep}`));
/** The only modules that write files (into a run's own staging area) or run a process (npm pack). */
const ASSEMBLY_WRITERS = new Set(["assemble.ts", "npm.ts", "pack.ts", "gate.ts", "bundle.ts", "safeguard.ts", "acquire.ts", "verify-runs.ts", "studio-run.ts", "terminal-run.ts", "document-run.ts", "records.ts", "records-run.ts", "commands-run.ts", "archive-run.ts", "tree-run.ts", "session-run.ts"]);
const PROCESS_RUNNERS = new Set(["npm.ts", "gate.ts", "safeguard.ts", "isolation.ts", "acquire.ts", "verify-runs.ts", "linux-environments.ts", "studio-run.ts", "terminal-run.ts", "document-run.ts", "records-run.ts", "tree-run.ts", "session-run.ts"]);
const FILE_READERS = new Set(["contract.ts", "run.ts", "assemble.ts", "npm.ts", "pack.ts", "source.ts", "gate.ts", "bundle.ts", "evidence.ts", "safeguard.ts", "isolation.ts", "acquire.ts", "verify-runs.ts", "studio-run.ts", "terminal-run.ts", "document-run.ts", "records.ts", "records-run.ts", "commands-run.ts", "archive-run.ts", "tree-run.ts", "session-run.ts", "page.ts"]);
/** The modules allowed to read the clock (the staging name) or the environment (npm's PATH; the test-only pause variable). */
const CLOCK_AND_ENVIRONMENT = new Set(["npm.ts", "pack.ts", "gate.ts", "safeguard.ts", "studio-run.ts", "terminal-run.ts", "session-run.ts"]);
const tests = filesUnder(path.join(toolRoot, "test"), (file) => /\.(ts|mjs|js)$/.test(file)).filter((file) => path.resolve(file) !== thisFile);
const read = (file: string): string => withoutComments(readFileSync(file, "utf8"));
const label = (file: string): string => path.relative(toolRoot, file);

describe("the workspace is development infrastructure (plan §4.1)", () => {
  const repositoryManifest = (dir: string): { workspaces?: string[]; dependencies?: Record<string, string>; devDependencies?: Record<string, string>; private?: boolean; files?: string[]; scripts?: Record<string, string> } =>
    JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as never;
  const own = repositoryManifest(toolRoot);

  it("is private, ships nothing and has the standard four scripts", () => {
    expect(own.private).toBe(true);
    expect(own.files).toEqual([]);
    expect(Object.keys(own.scripts ?? {}).sort()).toEqual(["build", "lint", "test", "typecheck"]);
  });

  it("is listed in the root workspaces and no other workspace depends on it", () => {
    const root = path.resolve(toolRoot, "..", "..");
    expect(repositoryManifest(root).workspaces).toContain("tools/distribution");
    const manifests = ["apps", "packages"].flatMap((group) =>
      readdirSync(path.join(root, group), { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join(root, group, entry.name)),
    ).concat([path.join(root, "tests", "reporter"), path.join(root, "tools", "methodology")]);
    for (const dir of manifests) {
      const manifest = repositoryManifest(dir);
      const names = Object.keys({ ...manifest.dependencies, ...manifest.devDependencies });
      expect(names, label(dir)).not.toContain("@rdd-toolkit/distribution-tools");
    }
  });

  it("has exactly one runtime dependency: the methodology package", () => {
    expect(Object.keys(own.dependencies ?? {})).toEqual(["@rdd-toolkit/methodology"]);
  });
});

describe("the contract is authored by people, never written or refreshed by code (FR-007, AC-007)", () => {
  it("finds sources", () => {
    expect(sources.length).toBeGreaterThan(5);
  });

  it("writes no file anywhere in the verification sources (only the assembly modules write, into their own staging area)", () => {
    const writers = ["writeFile", "writeFileSync", "appendFile", "appendFileSync", "mkdir", "mkdirSync", "mkdtemp", "mkdtempSync", "rm", "rmSync", "rmdir", "unlink", "unlinkSync", "rename", "renameSync", "copyFile", "copyFileSync", "cp", "symlink", "link", "truncate", "chmod", "createWriteStream", "open", "openSync"];
    const calls = new RegExp(`\\b(${writers.join("|")})\\s*\\(`);
    for (const file of sources) {
      if (ASSEMBLY_WRITERS.has(path.basename(file))) continue;
      const code = read(file);
      expect(code, label(file)).not.toMatch(calls);
      const imported = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']node:fs(?:\/promises)?["']/g)]
        .flatMap((match) => (match[1] ?? "").split(","))
        .map((name) => name.trim().split(/\s+as\s+/)[0] ?? "");
      expect(imported.filter((name) => writers.includes(name)), label(file)).toEqual([]);
    }
  });

  it("offers no mode that accepts, refreshes, updates or regenerates the contract from a build", () => {
    for (const file of sources) {
      expect(read(file), label(file)).not.toMatch(/--(accept|update|write|regenerate|snapshot|bless|refresh|fix|record|generate)\b/);
      expect(read(file), label(file)).not.toMatch(/\b(acceptActual|updateSnapshot|regenerateInventory|writeInventory|refreshInventory)\b/);
    }
  });

  it("reads contract files only through the loader, and no other module reads the filesystem except the command line", () => {
    for (const file of sources) {
      const name = path.basename(file);
      if (FILE_READERS.has(name)) continue;
      expect(read(file), label(file)).not.toMatch(/["']node:fs(\/promises)?["']/);
    }
    expect(read(path.join(toolRoot, "src", "run.ts"))).not.toMatch(/inventory\.json|descriptor\.json|exclusions\.json|scan-patterns\.json|policy\.json|required-disclosures\.json/);
  });
});

describe("local-first, no publication, no version-control commands (BR-2, FR-024, AC-024)", () => {
  it("imports no network module and uses no network API in any source", () => {
    for (const file of allSources) {
      const code = read(file);
      // Only the positive controls of the network blocks (isolation.ts) and the clients of the installed Studio run (studio-run.ts, loopback only) may use a socket, and only `node:net`.
      const allowed = ["isolation.ts", "studio-run.ts", "terminal-run.ts"].includes(path.basename(file)) ? "http|https|http2|tls|dgram|cluster|worker_threads" : "http|https|http2|net|tls|dgram|dns|dns\\/promises|cluster|worker_threads";
      expect(code, label(file)).not.toMatch(new RegExp(`["']node:(${allowed})["']`));
      // `fetch` is allowed in acquire.ts only: the one entry that may use the network, never imported by anything.
      // studio-run.ts and terminal-run.ts name the WebSocket handshake headers it writes by hand to a loopback socket; it uses no WebSocket API.
      const name = path.basename(file);
      const apis = name === "acquire.ts" ? /\b(XMLHttpRequest|WebSocket|EventSource)\b/ : name === "studio-run.ts" || name === "terminal-run.ts" ? /\b(fetch|XMLHttpRequest|EventSource|new WebSocket)\b/ : /\b(fetch|XMLHttpRequest|WebSocket|EventSource)\b/;
      expect(code, label(file)).not.toMatch(apis);
    }
  });

  it("runs a process only in npm.ts (the isolated npm pack) and gate.ts (the gate runner); other modules may import types only", () => {
    for (const file of sources) {
      if (PROCESS_RUNNERS.has(path.basename(file))) continue;
      expect(read(file).replace(/^import type [^\n]*\n/gm, ""), label(file)).not.toMatch(/child_process|(?<![.\w])(spawn|spawnSync|exec|execSync|execFile|execFileSync|fork)\s*\(/);
    }
  });

  it("names no publication, login, token or version-control command in any source, test or script", () => {
    const scripts = JSON.stringify(JSON.parse(readFileSync(path.join(toolRoot, "package.json"), "utf8")).scripts);
    const rootScripts = JSON.stringify(JSON.parse(readFileSync(path.join(toolRoot, "..", "..", "package.json"), "utf8")).scripts);
    const forbidden = [new RegExp(`npm\\s+${"publish"}`), new RegExp(`npm\\s+(${"login"}|${"adduser"}|${"token"}|${"whoami"}|${"logout"})`), new RegExp(`git\\s+(${"commit"}|${"add"}|${"push"}|${"tag"})\\b`)];
    for (const text of [scripts, rootScripts]) {
      for (const pattern of forbidden) expect(text, String(pattern)).not.toMatch(pattern);
    }
    for (const file of [...allSources, ...tests]) {
      for (const pattern of forbidden) expect(readFileSync(file, "utf8"), `${label(file)} ${String(pattern)}`).not.toMatch(pattern);
    }
  });

  it("reads no environment variable, clock or random value outside npm.ts and pack.ts", () => {
    for (const file of sources) {
      if (CLOCK_AND_ENVIRONMENT.has(path.basename(file))) continue;
      const text = path.basename(file) === "page.ts" ? read(file).replace(/process\.env\["NODE_ENV"\]|"process\.env\.NODE_ENV"/g, "") : read(file);
      expect(text, label(file)).not.toMatch(/process\s*\.\s*env|\bDate\b|Math\.random|randomUUID|randomBytes/);
    }
  });
});

describe("the strict reader and the safety rules are pure (plan §4.5)", () => {
  it("imports only zlib (the reader) and nothing at all from node: (the safety rules)", () => {
    const imports = (file: string): string[] => [...readFileSync(path.join(toolRoot, "src", file), "utf8").matchAll(/from\s*["']([^"']+)["']/g)].map((match) => match[1] as string);
    expect(imports("tar.ts")).toEqual(["node:zlib"]);
    expect(imports("safety.ts")).toEqual(["./tar.js"]);
    expect(imports("exclusions.ts").filter((specifier) => specifier.startsWith("node:"))).toEqual([]);
    expect(imports("policy.ts").filter((specifier) => specifier.startsWith("node:"))).toEqual([]);
  });
});

describe("assembly never reads the shared build output (plan §4.3 step 1, R-14)", () => {
  it("emits through the program API into memory and names no workspace dist directory", () => {
    for (const name of ["emit.ts", "assemble.ts"]) {
      const code = read(path.join(toolRoot, "src", name));
      expect(code, name).not.toMatch(/["'`]dist["'`]\s*\)/);
      expect(code, name).not.toMatch(/\.d\.ts|tsbuildinfo/);
    }
    expect(read(path.join(toolRoot, "src", "emit.ts"))).toMatch(/noCheck:\s*true/);
  });

  it("confines writes to the staging directory the caller owns", () => {
    const code = read(path.join(toolRoot, "src", "assemble.ts"));
    for (const call of code.matchAll(/(writeFileSync|mkdirSync|chmodSync)\(([^,)]*)/g)) {
      expect(call[2], `${call[1] ?? ""}(${call[2] ?? ""}`).toMatch(/target|packageDirectory/);
    }
  });
});

describe("the packing command's writes, removals and test hook are confined (FR-002, BR-12, plan §4.6)", () => {
  const pack = read(path.join(toolRoot, "src", "pack.ts"));

  it("publishes with exactly one non-replacing hard link, and uses no rename, copy, unlink or truncate", () => {
    expect([...pack.matchAll(/\blinkSync\(/g)]).toHaveLength(1);
    expect(pack).toMatch(/linkSync\(candidate\.tarballPath, finalPath\)/);
    expect(pack).not.toMatch(/\b(renameSync|rename|copyFileSync|copyFile|unlinkSync|unlink|truncate|truncateSync|chmodSync|appendFileSync|symlinkSync)\s*\(/);
  });

  it("removes only paths inside the run's own staging area", () => {
    for (const call of pack.matchAll(/\b(rmSync|rmdirSync)\(([^,)]*)/g)) expect(call[2], `${call[1] ?? ""}(${call[2] ?? ""}`).toMatch(/staging/);
  });

  it("writes only the test-only handshake file, and reads the environment only for the pause variable", () => {
    const writes = [...pack.matchAll(/\bwriteFileSync\(([^,)]*)/g)].map((match) => match[1]);
    expect(writes).toEqual(["hook.handshake"]);
    const reads = [...pack.matchAll(/process\.env\[([^\]]*)\]/g)].map((match) => match[1]);
    expect(reads).toEqual(["PAUSE_VARIABLE"]);
    expect(pack).toMatch(/export const PAUSE_VARIABLE = "RDD_DISTRIBUTION_TEST_PAUSE"/);
  });

  it("offers the pause variable to no command-line option, and no other module names it", () => {
    for (const file of sources) {
      if (path.basename(file) === "pack.ts") continue;
      expect(read(file), label(file)).not.toMatch(/RDD_DISTRIBUTION_TEST_PAUSE|--pause/);
    }
  });
});

describe("the root package cannot produce a second distribution tarball (D-2)", () => {
  const root = JSON.parse(readFileSync(path.join(toolRoot, "..", "..", "package.json"), "utf8")) as { name: string; version?: string; private?: boolean; scripts: Record<string, string> };

  it("is renamed, versionless and private, and the convenience script calls the gate form's command after the build", () => {
    expect(root.name).toBe("rdd-toolkit-repository");
    expect(root.version).toBeUndefined();
    expect(root.private).toBe(true);
    expect(root.scripts["distribution:pack"]).toBe("TURBO_TELEMETRY_DISABLED=1 turbo run build && node tools/distribution/dist/cli.js pack");
  });
});

describe("the installed-package harness is self-contained (plan §4.7)", () => {
  const harness = filesUnder(path.join(toolRoot, "src", "harness"), (file) => file.endsWith(".ts"));

  it("imports only Node built-ins and its own modules, so the folder can be copied alone into a container", () => {
    expect(harness.length).toBeGreaterThanOrEqual(5);
    for (const file of harness) {
      for (const match of readFileSync(file, "utf8").matchAll(/from\s*["']([^"']+)["']/g)) {
        const specifier = match[1] as string;
        expect(specifier.startsWith("node:") || /^\.\/[a-z-]+\.js$/.test(specifier), `${label(file)} imports ${specifier}`).toBe(true);
      }
    }
  });

  it("names no repository path, no contract file and no development-copy file, and uses no network API", () => {
    for (const file of harness) {
      const code = read(file);
      expect(code, label(file)).not.toMatch(/inventory\.json|descriptor\.json|tools\/distribution|apps\/cli|packages\//);
      expect(code, label(file)).not.toMatch(/\b(fetch|XMLHttpRequest|WebSocket)\b|["']node:(http|https|net|dns|tls|dgram)["']/);
    }
  });
});

describe("acquisition and Docker are separate from packing and verification (FR-024, AC-024)", () => {
  it("is imported by no module, script or test (it is run by hand)", () => {
    for (const file of [...allSources, ...tests]) {
      expect(readFileSync(file, "utf8"), label(file)).not.toMatch(/from\s*["'][^"']*\/acquire(\.js)?["']|import\(\s*["'][^"']*acquire/);
    }
    const scripts = JSON.stringify(JSON.parse(readFileSync(path.join(toolRoot, "package.json"), "utf8")).scripts) + JSON.stringify(JSON.parse(readFileSync(path.join(toolRoot, "..", "..", "package.json"), "utf8")).scripts);
    expect(scripts).not.toMatch(/acquire/);
  });

  it("names docker only in the acquisition entry and the Linux run, and in the tests of those", () => {
    const allowed = new Set(["acquire.ts", "verify-runs.ts", "linux-environments.ts", "acquire.test.ts", "runs.test.ts", "linux-environments.test.ts"]);
    for (const file of [...allSources, ...tests]) {
      if (allowed.has(path.basename(file))) continue;
      expect(read(file), label(file)).not.toMatch(/\bdocker\b/i);
    }
  });

  it("downloads nothing but the official Node distribution and its checksum file, from nodejs.org", () => {
    const urls = [...read(path.join(toolRoot, "src", "acquire.ts")).matchAll(/https?:\/\/[^"'`\s)]+/g)].map((match) => match[0]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url.startsWith("https://nodejs.org/dist/"), url).toBe(true);
  });
});
