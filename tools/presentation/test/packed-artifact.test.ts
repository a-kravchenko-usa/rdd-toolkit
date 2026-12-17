import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listFiles, npmEnvironment } from "../src/build.js";
import { buildArtifact, type Built } from "../src/builder.js";
import { staticProblems } from "../src/builders/presentation-checks.js";
import { presentationBuilder } from "../src/builders/presentation.js";
import { repositoryRoot } from "../src/root.js";

// Story v3/005, Slice 9 (IT-R11; FR-031, FR-049, F8-1): the packed presentation artifact, built fresh from the working tree, installed offline into a
// scratch consumer the way a consumer installs it (an exact `file:` dependency, scripts ignored, React and React DOM from the local npm cache), and
// then used as that consumer would: imported by plain Node with no loader, rendered to static markup with no DOM, and bundled by Vite for a browser.
// Nothing here reads the workspace's own package: every module comes from the consumer's `node_modules`.

const T = 240_000;
const temporary: string[] = [];
const tempDir = (prefix: string): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporary.push(directory);
  return directory;
};
const PROBE = path.join(repositoryRoot, "packages/presentation/test/support/node-probe.mjs");
const reactVersion = (name: string): string => (JSON.parse(readFileSync(path.join(repositoryRoot, "node_modules", name, "package.json"), "utf8")) as { version: string }).version;

let built: Built;
let consumer: string;
let installed: string;
let manifest: { name: string; version: string; exports: Record<string, string | Record<string, string>>; sideEffects: string[]; dependencies?: Record<string, string> };

beforeAll(() => {
  built = buildArtifact(presentationBuilder, repositoryRoot, null, tempDir("rdd-it-r11-build-"), "1.0.0", { release: "local-it-r11", commit: "0".repeat(40) });
  consumer = tempDir("rdd-it-r11-consumer-");
  mkdirSync(path.join(consumer, "vendor"));
  const file = path.basename(built.tarball);
  writeFileSync(path.join(consumer, "vendor", file), readFileSync(built.tarball));
  writeFileSync(
    path.join(consumer, "package.json"),
    `${JSON.stringify({ name: "it-r11-consumer", private: true, version: "0.0.0", type: "module", dependencies: { "@rdd-toolkit/presentation": `file:vendor/${file}`, react: reactVersion("react"), "react-dom": reactVersion("react-dom") } }, null, 2)}\n`,
  );
  const install = spawnSync("npm", ["install", "--offline", "--ignore-scripts", "--no-audit", "--no-fund"], { cwd: consumer, encoding: "utf8", env: npmEnvironment() });
  expect(install.status, install.stderr).toBe(0);
  installed = path.join(consumer, "node_modules", "@rdd-toolkit", "presentation");
  manifest = JSON.parse(readFileSync(path.join(installed, "package.json"), "utf8")) as typeof manifest;
}, T);

afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

describe("offline installation (IT-R11)", () => {
  it("installs exactly the tarball's files, under the integrity npm records for it", () => {
    const lock = JSON.parse(readFileSync(path.join(consumer, "package-lock.json"), "utf8")) as { packages: Record<string, { integrity?: string; version?: string }> };
    expect(lock.packages["node_modules/@rdd-toolkit/presentation"]).toMatchObject({ version: "1.0.0", integrity: built.integrity });
    expect(listFiles(installed)).toEqual([...built.files.keys()].sort());
    for (const [file, bytes] of built.files) expect(readFileSync(path.join(installed, file)).equals(bytes), file).toBe(true);
  });

  it("brings no package but React, React DOM, its exact runtime dependencies and what they need, and lists every runtime dependency in its notices", () => {
    const present = listFiles(path.join(consumer, "node_modules")).map((file) => file.split("/")[0]!.startsWith("@") ? file.split("/").slice(0, 2).join("/") : file.split("/")[0]!).filter((name, index, all) => all.indexOf(name) === index && name !== ".package-lock.json").sort();
    // Story v3/005, Slices 14 and 15 (PD-1): what may be present is what is reachable from the package's own dependencies and from React and React DOM, and nothing more
    const needed = new Set<string>();
    const queue = ["@rdd-toolkit/presentation", "react", "react-dom"];
    while (queue.length > 0) {
      const name = queue.shift()!;
      if (needed.has(name) || !present.includes(name)) continue;
      needed.add(name);
      const own = JSON.parse(readFileSync(path.join(consumer, "node_modules", name, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
      queue.push(...Object.keys(own.dependencies ?? {}));
    }
    expect(present).toEqual([...needed].sort());
    expect(Object.keys(manifest.dependencies ?? {}).length).toBeGreaterThan(0);
    for (const [name, version] of Object.entries(manifest.dependencies ?? {})) expect((JSON.parse(readFileSync(path.join(consumer, "node_modules", name, "package.json"), "utf8")) as { version: string }).version, name).toBe(version);
    const notices = readFileSync(path.join(installed, "THIRD-PARTY-NOTICES.md"), "utf8");
    for (const name of Object.keys(manifest.dependencies ?? {})) expect(notices, name).toContain(`\`${name}\``);
    expect(readFileSync(path.join(installed, "LICENSE"), "utf8")).toMatch(/^MIT License/);
  });

  it("keeps every entry's closure within what it may import, on the installed files (no Markdown, CodeMirror or Lezer outside ./preview and ./source)", () => {
    const files = new Map(listFiles(installed).map((file) => [file, readFileSync(path.join(installed, file))]));
    expect(staticProblems(files)).toEqual([]);
  });
});

describe("plain Node, with no loader, no hook and no DOM (IT-R11, F8-1)", () => {
  let report: { dom: boolean; loaders: string[]; resolved: Record<string, string>; exports: Record<string, string[]>; touched: string[]; markup: string | null; errors: string[] };
  const subpaths = (): string[] => Object.entries(manifest.exports).filter(([, target]) => (typeof target === "string" ? target : (target["node"] ?? target["default"]!)).endsWith(".js")).map(([subpath]) => subpath);

  beforeAll(() => {
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "NODE_OPTIONS" && !name.startsWith("VITEST") && name !== "NODE_ENV"));
    const result = spawnSync(process.execPath, [PROBE, JSON.stringify(subpaths())], { cwd: consumer, env, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    report = JSON.parse(result.stdout) as typeof report;
  });

  it("imports every entry of the installed package by its name", () => {
    expect(report.dom).toBe(false);
    expect(report.loaders).toEqual([]);
    expect(report.errors).toEqual([]);
    expect(Object.keys(report.exports).sort()).toEqual(subpaths().sort());
  });

  it("resolves the node condition where there is one, and otherwise the only target", () => {
    for (const subpath of subpaths()) {
      const target = manifest.exports[subpath]!;
      expect(report.resolved[subpath], subpath).toBe((typeof target === "string" ? target : (target["node"] ?? target["default"]!)).replace(/^\.\//, ""));
    }
    expect(report.resolved["./foundation"]).toBe("dist/foundation/index.js");
  });

  it("touches no document or window while importing, and renders the foundation to static markup with neither defined", () => {
    expect(report.touched).toEqual([]);
    expect(report.markup).toMatch(/^<div class="rdd-region probe" data-layout="viewport">/);
    expect(report.exports["./appearance"]).toEqual(["basePalette", "environmentAt", "referenceValues"]);
    expect(report.exports["./snapshot"]).toEqual(["SNAPSHOT_RULES", "deriveSnapshot", "snapshotOf", "validateSnapshot"]);
  });
});

describe("a Vite build of a minimal consumer from the installed package (IT-R11)", () => {
  interface Vite {
    build(config: Record<string, unknown>): Promise<unknown>;
  }
  let output: Map<string, string>;
  const loaded = new Set<string>();

  beforeAll(async () => {
    writeFileSync(
      path.join(consumer, "main.js"),
      [
        'import { createElement as h } from "react";',
        'import { createRoot } from "react-dom/client";',
        'import { environmentAt } from "@rdd-toolkit/presentation/appearance";',
        'import { validateSnapshot } from "@rdd-toolkit/presentation/snapshot";',
        'import { Region } from "@rdd-toolkit/presentation/foundation";',
        'createRoot(document.getElementById("root")).render(h(Region, { layout: "viewport" }, String(environmentAt(new Date()).ui), String(validateSnapshot({}).length)));',
        "",
      ].join("\n"),
    );
    writeFileSync(path.join(consumer, "index.html"), '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><title>Consumer</title></head><body><div id="root"></div><script type="module" src="./main.js"></script></body></html>\n');
    const vite = (await import(pathToFileURL(createRequire(path.join(repositoryRoot, "apps/studio/package.json")).resolve("vite")).href)) as Vite;
    const before = process.env["NODE_ENV"];
    process.env["NODE_ENV"] = "production";
    try {
      const result = (await vite.build({
        configFile: false,
        root: consumer,
        base: "/",
        mode: "production",
        logLevel: "silent",
        define: { "process.env.NODE_ENV": '"production"' },
        plugins: [{ name: "it-r11-observer", enforce: "pre", load: (id: string) => void loaded.add(id.split("?")[0]!) }],
        build: { write: false, target: "es2022", cssCodeSplit: false, assetsInlineLimit: 0, modulePreload: { polyfill: false } },
      })) as { output: { fileName: string; code?: string; source?: string | Uint8Array }[] };
      output = new Map(result.output.map((item) => [item.fileName, item.code ?? Buffer.from(item.source ?? "").toString("utf8")]));
    } finally {
      if (before === undefined) delete process.env["NODE_ENV"];
      else process.env["NODE_ENV"] = before;
    }
  }, T);

  it("resolves the browser module of ./foundation and delivers its stylesheet into the bundle", () => {
    const fromPackage = [...loaded].filter((id) => id.includes("/node_modules/@rdd-toolkit/presentation/")).map((id) => id.slice(id.indexOf("/node_modules/@rdd-toolkit/presentation/") + "/node_modules/@rdd-toolkit/presentation/".length));
    expect(fromPackage).toContain("dist/foundation/browser.js");
    expect(fromPackage).toContain("dist/foundation/index.js");
    expect(fromPackage).toContain("dist/foundation/world.css");
    const sheets = [...output].filter(([name]) => name.endsWith(".css"));
    expect(sheets.length).toBe(1);
    const css = sheets[0]![1];
    expect(css).toMatch(/\.rdd-region\[data-layout=viewport\]\{/);
    expect(css.length).toBeGreaterThan(1000);
  });

  it("takes nothing from the workspace's own package or from another copy", () => {
    expect([...loaded].filter((id) => /[\\/]packages[\\/]presentation[\\/]/.test(id))).toEqual([]);
    expect([...output.keys()].filter((name) => name.endsWith(".js")).length).toBe(1);
  });
});

describe("the entry rule in the release tool's own checks, on planted packages (F8-1)", () => {
  const plant = (change: (files: Map<string, Buffer>) => void): string[] => {
    const files = new Map(built.files);
    change(files);
    return staticProblems(files);
  };
  const json = (files: Map<string, Buffer>): Record<string, unknown> & { exports: Record<string, unknown>; sideEffects: string[] } => JSON.parse(files.get("package.json")!.toString("utf8")) as Record<string, unknown> & { exports: Record<string, unknown>; sideEffects: string[] };
  const setJson = (files: Map<string, Buffer>, value: unknown): void => void files.set("package.json", Buffer.from(JSON.stringify(value)));

  it("accepts the package as built", () => {
    expect(staticProblems(built.files)).toEqual([]);
  });

  it("refuses an entry whose Node target reaches a stylesheet", () => {
    const problems = plant((files) => {
      const pkg = json(files);
      pkg.exports["./foundation"] = { types: "./dist/foundation/index.d.ts", default: "./dist/foundation/browser.js" };
      setJson(files, pkg);
    });
    expect(problems.join("\n")).toMatch(/node: \.\/foundation resolves in Node to package\/dist\/foundation\/browser\.js, which reaches the stylesheet import/);
  });

  it("refuses a browser module that holds anything but its stylesheets and the re-export", () => {
    const problems = plant((files) => files.set("dist/foundation/browser.js", Buffer.from('import "./world.css";\nexport const extra = 1;\nexport * from "./index.js";\n')));
    expect(problems.join("\n")).toMatch(/node: package\/dist\/foundation\/browser\.js holds "export const extra = 1;"/);
  });

  it("refuses conditions in another order, and a stylesheet module left out of sideEffects", () => {
    const order = plant((files) => {
      const pkg = json(files);
      pkg.exports["./foundation"] = { types: "./dist/foundation/index.d.ts", default: "./dist/foundation/browser.js", node: "./dist/foundation/index.js" };
      setJson(files, pkg);
    });
    expect(order.join("\n")).toMatch(/node: \.\/foundation has the conditions types, default, node, not types, node and default/);
    const effects = plant((files) => setJson(files, { ...json(files), sideEffects: ["**/*.css"] }));
    expect(effects.join("\n")).toMatch(/styles: package\/dist\/foundation\/browser\.js imports a stylesheet and package\.json does not declare it in sideEffects/);
  });
});
