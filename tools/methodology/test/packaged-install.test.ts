import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { methodologyLocation, parseManifest, sha256Hex, toStoragePath } from "@rdd-toolkit/methodology";
import { verifyIntegrity } from "../src/integrity.js";

// Packaged-install verification (FR-017, AC-001, AC-016, AC-017): pack the methodology package and
// the packages Core needs, install the tarballs offline into an isolated prefix whose path contains
// a space and non-ASCII characters, and read the distribution through the installed Core. It
// asserts the methodology package's own contents, not the Toolkit's final packaging policy (Story 008).
vi.setConfig({ testTimeout: 180_000, hookTimeout: 180_000 });

const repositoryDirectory = path.resolve(import.meta.dirname, "../../..");
const CHAIN = ["packages/methodology", "packages/schemas", "packages/core"];
const packageDirectory = path.dirname(methodologyLocation.manifestPath);
const ledgerPath = path.join(packageDirectory, "version-ledger.json");

interface GlobalNames {
  modules: string[];
  bin: string[];
}

interface Probe {
  version: string;
  location: { resourceRoot: string; manifestPath: string };
  resources: Array<{ path: string; kind: string; size: number; sha256: string; base64: string }>;
}

let temporary = "";
let prefix = "";
let isolated: NodeJS.ProcessEnv;
let globalBefore: GlobalNames;
let artifactsBefore = "";
let methodologyTarball = "";
let probe: Probe;

/** One checksum over the three development artifacts: resources, manifest and ledger. */
function artifactChecksum(): string {
  const lines: string[] = [];
  function walk(directory: string, prefixName: string): void {
    for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) walk(full, `${prefixName}${entry.name}/`);
      else lines.push(`${prefixName}${entry.name} ${sha256Hex(readFileSync(full))}`);
    }
  }
  walk(methodologyLocation.resourceRoot, "resources/");
  lines.push(`manifest.json ${sha256Hex(readFileSync(methodologyLocation.manifestPath))}`);
  lines.push(`version-ledger.json ${sha256Hex(readFileSync(ledgerPath))}`);
  return sha256Hex(lines.join("\n"));
}

function isolatedEnv(home: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of Object.keys(env)) if (key.toLowerCase().startsWith("npm_") || key === "INIT_CWD") delete env[key];
  return {
    ...env,
    HOME: home,
    npm_config_cache: path.join(home, ".npm"),
    npm_config_userconfig: path.join(home, ".npmrc"),
    npm_config_globalconfig: path.join(home, ".npmrc-global"),
    npm_config_update_notifier: "false",
  };
}

function npm(args: string[], options: { cwd: string; env: NodeJS.ProcessEnv }): string {
  const result = spawnSync("npm", args, { cwd: options.cwd, env: options.env, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`npm ${args.join(" ")} failed (${String(result.status)}):\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

function globalNames(): GlobalNames {
  // A read-only query against the developer's real npm configuration.
  const real: NodeJS.ProcessEnv = { ...process.env };
  for (const key of Object.keys(real)) if (key.toLowerCase().startsWith("npm_") || key === "INIT_CWD") delete real[key];
  const globalPrefix = spawnSync("npm", ["prefix", "-g"], { env: real, encoding: "utf8" }).stdout.trim();
  const list = (directory: string): string[] => (existsSync(directory) ? readdirSync(directory).sort() : []);
  return { modules: list(path.join(globalPrefix, "lib", "node_modules")), bin: list(path.join(globalPrefix, "bin")) };
}

describe("packaged install (offline, isolated prefix)", () => {
  beforeAll(() => {
    globalBefore = globalNames();
    artifactsBefore = artifactChecksum();
    temporary = mkdtempSync(path.join(os.tmpdir(), "rdd install ü é 日本 "));
    const home = path.join(temporary, "home");
    const tarballs = path.join(temporary, "tarballs");
    prefix = path.join(temporary, "prefix");
    for (const directory of [home, tarballs, prefix]) mkdirSync(directory);
    isolated = isolatedEnv(home);

    for (const workspace of CHAIN) {
      npm(["pack", "--workspace", workspace, "--pack-destination", tarballs, "--silent"], { cwd: repositoryDirectory, env: isolated });
    }
    const files = readdirSync(tarballs).filter((name) => name.endsWith(".tgz")).map((name) => path.join(tarballs, name));
    expect(files).toHaveLength(CHAIN.length);
    methodologyTarball = files.find((file) => path.basename(file).includes("methodology")) ?? "";
    npm(["install", "--prefix", prefix, "--offline", "--no-audit", "--no-fund", ...files], { cwd: temporary, env: isolated });

    // The probe lives outside the repository, so it can only resolve the installed copies.
    const script = path.join(prefix, "probe.mjs");
    writeFileSync(
      script,
      [
        'import { getMethodologyVersion, listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";',
        'import { methodologyLocation } from "@rdd-toolkit/methodology";',
        "const resources = [];",
        "for (const r of await listMethodologyResources()) {",
        "  const bytes = await readMethodologyResource(r.path);",
        '  resources.push({ ...r, base64: Buffer.from(bytes).toString("base64") });',
        "}",
        "process.stdout.write(JSON.stringify({ version: await getMethodologyVersion(), location: methodologyLocation, resources }));",
        "",
      ].join("\n"),
    );
    const run = spawnSync(process.execPath, [script], { cwd: temporary, env: isolated, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    expect(run.stderr).toBe("");
    expect(run.status).toBe(0);
    probe = JSON.parse(run.stdout) as Probe;
  });

  afterAll(() => {
    if (temporary !== "") rmSync(temporary, { recursive: true, force: true });
  });

  it("is installed in a path with a space and non-ASCII characters, and reads the installed copy", () => {
    expect(prefix).toContain(" ü é 日本 ");
    // Node reports the real path of an installed module (on macOS the temporary directory lies behind a link).
    const installed = realpathSync(path.join(prefix, "node_modules", "@rdd-toolkit", "methodology"));
    expect(probe.location.resourceRoot).toBe(path.join(installed, "resources"));
    expect(probe.location.manifestPath).toBe(path.join(installed, "manifest.json"));
  });

  it("lists and reads the full resource set through the installed public interfaces, with no network and no build step", () => {
    const manifest = parseManifest(readFileSync(methodologyLocation.manifestPath, "utf8"));
    expect(probe.version).toBe(manifest.methodologyVersion);
    expect(probe.resources.map(({ path: name, kind, size, sha256 }) => ({ path: name, kind, size, sha256 }))).toEqual(manifest.resources);
    expect(probe.resources.length).toBeGreaterThan(0);
  });

  it("serves bytes equal to the repository's distributed copy", () => {
    for (const resource of probe.resources) {
      const bytes = Buffer.from(resource.base64, "base64");
      expect(sha256Hex(bytes), resource.path).toBe(resource.sha256);
      const last = path.join(methodologyLocation.resourceRoot, ...toStoragePath(resource.path).split("/"));
      expect(bytes.equals(readFileSync(last)), resource.path).toBe(true);
    }
  });

  it("verifies the installed copy against its manifest", async () => {
    const installed = path.join(prefix, "node_modules", "@rdd-toolkit", "methodology");
    expect(await verifyIntegrity({ resourceRoot: path.join(installed, "resources"), manifestPath: path.join(installed, "manifest.json") })).toEqual([]);
  });

  it("packs only package.json, built code, the manifest and the resources: no ledger, tests or fixtures", () => {
    const listing = spawnSync("tar", ["-tzf", methodologyTarball], { encoding: "utf8" });
    expect(listing.status).toBe(0);
    const entries = listing.stdout.split("\n").filter((line) => line !== "" && !line.endsWith("/"));
    expect(entries.length).toBeGreaterThan(0);
    for (const entry of entries) expect(entry, entry).toMatch(/^package\/(package\.json|manifest\.json|dist\/.+|resources\/.+)$/);
    expect(entries).toContain("package/manifest.json");
    expect(entries.some((entry) => entry.startsWith("package/resources/"))).toBe(true);
    expect(entries.some((entry) => /ledger/i.test(entry))).toBe(false);
    expect(existsSync(path.join(prefix, "node_modules", "@rdd-toolkit", "methodology", "version-ledger.json"))).toBe(false);
  });

  it("leaves the resources, the manifest and the ledger byte-identical after packing", () => {
    expect(artifactChecksum()).toBe(artifactsBefore);
  });

  it("cleans up and leaves the real global npm prefix untouched", () => {
    rmSync(temporary, { recursive: true, force: true });
    expect(existsSync(temporary)).toBe(false);
    expect(globalNames()).toEqual(globalBefore);
  });
});
