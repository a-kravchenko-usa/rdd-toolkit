import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { analyzeClosure, checkProbeImports } from "../src/closure.js";
import { stageCandidate } from "../src/assemble.js";
import { emitWorkspace } from "../src/emit.js";
import { buildPage } from "../src/page.js";
import { generatePackageJson } from "../src/package-json.js";
import { RewriteRefusal, rewriteSpecifiers } from "../src/rewrite.js";
import { readArchive } from "../src/tar.js";
import { inventoryEntries } from "../src/contract.js";
import type { Contract, Descriptor, Inventory } from "../src/contract.js";
import { verifyTarball } from "../src/verify.js";
import { checkoutDir } from "./support/checkout.js";
import { archiveOf, codesOf, contract, source, SYNTHETIC_SCAN_CONTEXT, validPackageJson, validSpecs, verifyArchive } from "./support/fixture.js";
import { TARBALL_NAME, TOOLKIT_VERSION } from "./support/version.js";

vi.setConfig({ testTimeout: 120_000 });

const temporary: string[] = [];
const tempDir = (): string => {
  const directory = mkdtempSync(path.join(os.tmpdir(), "dist-assembly-"));
  temporary.push(directory);
  return directory;
};
afterAll(() => {
  for (const directory of temporary) rmSync(directory, { recursive: true, force: true });
});

const ENTRIES = { core: "lib/core/dist/index.js", agents: "lib/agents/dist/index.js", cli: "dist/index.js" };
const rewrite = (file: string, text: string) => rewriteSpecifiers({ file, text, entries: ENTRIES, scope: "@rdd-toolkit/" });
const refusal = (file: string, text: string): RewriteRefusal => {
  try {
    rewrite(file, text);
  } catch (error) {
    if (error instanceof RewriteRefusal) return error;
    throw error;
  }
  throw new Error("accepted");
};

describe("emission equals the shared build output byte for byte, without reading or writing it (plan F-3)", () => {
  it.each(Object.entries(contract.descriptor.components))("%s", (_component, directory) => {
    const workspace = path.join(checkoutDir, directory);
    const emitted = emitWorkspace(workspace);
    const dist = path.join(workspace, "dist");
    const built = readdirSync(dist, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".js"))
      .map((entry) => path.relative(dist, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
      // Studio's built page (Vite's output) sits in the same dist/ but is not TypeScript emission: it is built separately and compared below.
      .filter((relative) => !relative.startsWith("page/"))
      .sort();
    expect(emitted.map((module) => module.path)).toEqual(built);
    for (const module of emitted) expect(module.text, module.path).toBe(readFileSync(path.join(dist, module.path), "utf8"));
  });

  it("leaves the workspace's dist untouched", () => {
    const file = path.join(checkoutDir, "apps", "cli", "dist", "main.js");
    const before = statSync(file).mtimeMs;
    emitWorkspace(path.join(checkoutDir, "apps", "cli"));
    expect(statSync(file).mtimeMs).toBe(before);
  });
});

describe("the specifier rewrite changes only the internal package specifiers (plan §4.3 step 2)", () => {
  it("rewrites static, re-export and literal dynamic specifiers to relative paths and preserves every other byte", () => {
    const text = [
      '// "@rdd-toolkit/core" in a comment stays',
      'import { a } from "@rdd-toolkit/core";',
      "import b from '@rdd-toolkit/agents';",
      'export * from "@rdd-toolkit/core";',
      'const text = "@rdd-toolkit/core";',
      'const lazy = await import("@rdd-toolkit/agents");',
      'import fs from "node:fs";',
      'import { c } from "./local.js";',
      "",
    ].join("\n");
    expect(rewrite("lib/foo/dist/x.js", text)).toBe(
      [
        '// "@rdd-toolkit/core" in a comment stays',
        'import { a } from "../../core/dist/index.js";',
        "import b from '../../agents/dist/index.js';",
        'export * from "../../core/dist/index.js";',
        'const text = "@rdd-toolkit/core";',
        'const lazy = await import("../../agents/dist/index.js");',
        'import fs from "node:fs";',
        'import { c } from "./local.js";',
        "",
      ].join("\n"),
    );
    expect(rewrite("dist/main.js", 'import { a } from "@rdd-toolkit/core";\n')).toBe('import { a } from "../lib/core/dist/index.js";\n');
    expect(rewrite("lib/core/dist/sub/y.js", 'import "@rdd-toolkit/agents";\n')).toBe('import "../../../agents/dist/index.js";\n');
  });

  it("returns text without internal specifiers unchanged", () => {
    const text = 'import path from "node:path";\nexport const x = 1;\n';
    expect(rewrite("dist/a.js", text)).toBe(text);
  });

  it.each([
    ["a bare specifier", 'import x from "left-pad";\n', "bare-specifier"],
    ["an unknown internal package", 'import x from "@rdd-toolkit/studio";\n', "bare-specifier"],
    ["a node: specifier that is not a built-in", 'import x from "node:not-a-module";\n', "not-a-builtin"],
    ["a non-literal import()", "const m = await import(name);\n", "non-literal-import"],
    ["a template-literal import()", "const m = await import(`./x.js`);\n", "non-literal-import"],
    ["require()", 'const x = require("./x.js");\n', "require-call"],
    ["import-equals", 'import x = require("./x.js");\n', "import-equals"],
    ["a relative specifier leaving the package", 'import x from "../../../outside.js";\n', "leaves-package"],
    ["a specifier written with an escape", 'import x from "\\u0061.js";\n', "complex-specifier"],
  ])("refuses %s", (_name, text, code) => {
    const error = refusal("dist/a.js", text);
    expect(error.code).toBe(code);
    expect(error.module).toBe("dist/a.js");
  });
});

describe("the module-graph closure (plan §4.3 step 3, C-4)", () => {
  const entry = (p: string, extra: Record<string, unknown> = {}) => ({ path: p, type: "file" as const, executable: false, ...extra });
  const inventory: Inventory = {
    components: [
      {
        name: "synthetic",
        summary: "synthetic",
        entries: [
          entry("bin/rdd.js", { executable: true, role: "executable-root" }),
          entry("dist/main.js"),
          entry("dist/index.js", { role: "verification-root", reason: "a probe imports it" }),
          entry("dist/probe-helper.js"),
          entry("lib/core/dist/index.js"),
        ],
      },
    ],
  };
  const descriptor: Descriptor = { ...contract.descriptor, omittedTypeOnlyModules: ["lib/core/dist/types.js"] };
  const base = new Map<string, string>([
    ["bin/rdd.js", 'import "../dist/main.js";\n'],
    ["dist/main.js", 'import "../lib/core/dist/index.js";\nimport fs from "node:fs";\n'],
    ["dist/index.js", 'import "./main.js";\nimport "./probe-helper.js";\n'],
    ["dist/probe-helper.js", "export {};\n"],
    ["lib/core/dist/index.js", "export {};\n"],
    ["lib/core/dist/types.js", "export {};\n"],
  ]);
  const analyze = (modules: Map<string, string>, phase: "assembly" | "archive" = "assembly", inv = inventory, desc = descriptor) => analyzeClosure({ modules, inventory: inv, descriptor: desc, phase });
  const codes = (modules: Map<string, string>, phase: "assembly" | "archive" = "assembly") => analyze(modules, phase).findings.map((finding) => finding.code);

  it("classifies runtime, verification-admitted and type-only omitted modules and finds nothing wrong", () => {
    const report = analyze(base);
    expect(report.findings).toEqual([]);
    expect(report.runtime).toEqual(["bin/rdd.js", "dist/main.js", "lib/core/dist/index.js"]);
    expect(report.verificationAdmitted).toEqual(["dist/index.js", "dist/probe-helper.js"]);
    expect(report.typeOnlyOmitted).toEqual(["lib/core/dist/types.js"]);
  });

  it("fails on an unnecessary module and on an undeclared one, naming them", () => {
    expect(analyze(new Map([...base, ["dist/orphan.js", "export {};\n"]]), "assembly").findings).toEqual([
      expect.objectContaining({ code: "undeclared-module", path: "dist/orphan.js" }),
    ]);
    const declaredOrphan: Inventory = { components: [{ ...inventory.components[0]!, entries: [...inventory.components[0]!.entries, entry("dist/orphan.js")] }] };
    expect(analyze(new Map([...base, ["dist/orphan.js", "export {};\n"]]), "assembly", declaredOrphan).findings).toEqual([
      expect.objectContaining({ code: "unnecessary-module", path: "dist/orphan.js" }),
    ]);
  });

  it("fails on a listed type-only module that has content, or that a root reaches", () => {
    expect(codes(new Map([...base, ["lib/core/dist/types.js", "export const x = 1;\n"]]))).toEqual(["omitted-module-not-type-only"]);
    expect(codes(new Map([...base, ["dist/main.js", 'import "../lib/core/dist/index.js";\nimport "../lib/core/dist/types.js";\n']]))).toEqual(["omitted-module-reachable"]);
  });

  it("fails when a runtime module imports a verification root", () => {
    expect(codes(new Map([...base, ["dist/main.js", 'import "../lib/core/dist/index.js";\nimport "./index.js";\n']]))).toEqual(["verification-root-imported-by-runtime"]);
  });

  it("fails on a bare specifier, an unresolved relative import, require() and a non-literal import()", () => {
    expect(codes(new Map([...base, ["dist/main.js", 'import "../lib/core/dist/index.js";\nimport "left-pad";\n']]))).toEqual(["bare-specifier"]);
    expect(codes(new Map([...base, ["dist/main.js", 'import "../lib/core/dist/index.js";\nimport "./missing.js";\n']]))).toEqual(["unresolved-import"]);
    expect(codes(new Map([...base, ["dist/main.js", 'import "../lib/core/dist/index.js";\nrequire("x");\n']]))).toEqual(["require-call"]);
    expect(codes(new Map([...base, ["dist/main.js", 'import "../lib/core/dist/index.js";\nawait import(x);\n']]))).toEqual(["non-literal-import"]);
  });

  it("fails when a declared root is missing, and in the archive phase when an omitted module is present", () => {
    const withoutRoot = new Map(base);
    withoutRoot.delete("bin/rdd.js");
    expect(codes(withoutRoot)).toEqual(expect.arrayContaining(["root-missing"]));
    expect(codes(base, "archive")).toEqual(["omitted-module-present"]);
  });

  it("bounds the imports of a verification probe to declared verification roots and runtime modules", () => {
    const report = analyze(base);
    expect(checkProbeImports(["dist/index.js", "lib/core/dist/index.js", "dist/main.js"], report, inventory)).toEqual([]);
    expect(checkProbeImports(["dist/probe-helper.js"], report, inventory).map((finding) => finding.code)).toEqual(["probe-import-outside-roots"]);
    expect(checkProbeImports(["dist/unknown.js"], report, inventory).map((finding) => finding.path)).toEqual(["dist/unknown.js"]);
  });
});

describe("the generated package.json (plan §4.3 step 5, AC-005)", () => {
  it("has the fixed key order, two-space indentation and one final LF", () => {
    const text = generatePackageJson(contract.descriptor, TOOLKIT_VERSION, "^20.19.0 || >=22.12.0", "publication");
    expect(text.endsWith("}\n")).toBe(true);
    expect(text.includes("\r")).toBe(false);
    expect(Object.keys(JSON.parse(text) as object)).toEqual(["name", "version", "description", "homepage", "repository", "bugs", "license", "type", "bin", "files", "engines"]);
    expect(text).toBe(`${JSON.stringify(validPackageJson(), null, 2)}\n`);
  });

  it("takes the version and the supported range only from its arguments, so a different declaration changes the output", () => {
    expect((JSON.parse(generatePackageJson(contract.descriptor, "4.5.6", "x")) as { version: string }).version).toBe("4.5.6");
    expect((JSON.parse(generatePackageJson(contract.descriptor, TOOLKIT_VERSION, ">=99")) as { engines: { node: string } }).engines.node).toBe(">=99");
  });
});

describe("staging a real candidate (the demo of slice 2)", () => {
  const stage = async () => {
    const staging = tempDir();
    const candidate = await stageCandidate({ repository: checkoutDir, contract, stagingDirectory: staging, contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract") });
    return { staging, candidate, bytes: readFileSync(candidate.tarballPath) };
  };
  const verify = (bytes: Buffer, sha256: string, overrides: Partial<Contract> = {}) =>
    verifyTarball({ tarball: bytes, expectedSha256: sha256, contract: { ...contract, ...overrides }, source, scanContext: SYNTHETIC_SCAN_CONTEXT });

  it("assembles the 284 declared entries from the current sources and verifies them", async () => {
    const { candidate, bytes } = await stage();
    expect(candidate.tarballName).toBe(TARBALL_NAME);
    expect(candidate.files.size).toBe(284);
    const report = verify(bytes, candidate.sha256);
    expect(report.steps.filter((step) => step.status === "failed").map((step) => step.findings)).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.entryCount).toBe(284);
    expect(candidate.closure?.runtime).toHaveLength(208);
    expect(candidate.closure?.verificationAdmitted).toEqual(["dist/index.js"]);
    expect(candidate.closure?.typeOnlyOmitted).toHaveLength(4);
  });

  it("stages Studio's page byte for byte as the shared build makes it, whatever NODE_ENV the process has, and writes nothing into the repository (plan R-4, Story v2/002)", async () => {
    const { candidate } = await stage();
    const shared = path.join(checkoutDir, "apps", "studio", "dist", "page");
    for (const relative of ["index.html", "assets/first-paint.js", "assets/studio.js", "assets/studio.css"]) {
      expect(candidate.files.get(`lib/studio/dist/page/${relative}`)?.equals(readFileSync(path.join(shared, relative))), relative).toBe(true);
    }
    expect([...candidate.files.keys()].filter((file) => file.startsWith("lib/studio/dist/page/")).sort()).toEqual(["lib/studio/dist/page/assets/first-paint.js", "lib/studio/dist/page/assets/studio.css", "lib/studio/dist/page/assets/studio.js", "lib/studio/dist/page/index.html"]);
    const before = process.env["NODE_ENV"];
    const built = await buildPage(path.join(checkoutDir, "apps", "studio"), "lib/studio/dist/page");
    expect(process.env["NODE_ENV"]).toBe(before);
    // Story v2/005, gate PA-1: the seven of the earlier gates plus the 64 packages of the editor and the renderer; the page build and the descriptor name the same set.
    expect(built.bundledPackages).toEqual(expect.arrayContaining(["@xterm/addon-fit", "@xterm/addon-unicode11", "@xterm/addon-web-links", "@xterm/xterm", "react", "react-dom", "scheduler"]));
    expect(built.bundledPackages).toEqual(contract.descriptor.bundled.map((component) => component.name).sort());
    expect(built.bundledPackages).toHaveLength(71);
    expect(built.files.get("lib/studio/dist/page/assets/studio.js")?.toString("utf8")).not.toContain(checkoutDir);
    const temp = path.join(checkoutDir, "apps", "studio", "node_modules", ".vite-temp");
    expect(existsSync(temp) ? readdirSync(temp).filter((name) => name.includes("vite.config")) : []).toEqual([]);
  });

  it("vendors node-pty's darwin-arm64, linux-arm64 and linux-x64 subset as byte-identical copies of the locked installation, with the helper executable and the native module not (Story v2/004, PD-2)", async () => {
    const { candidate } = await stage();
    const entries = inventoryEntries(contract.inventory).filter((candidateEntry) => candidateEntry.path.startsWith("lib/node-pty/"));
    expect(entries).toHaveLength(11);
    for (const entry of entries) {
      expect(candidate.files.get(entry.path)?.equals(readFileSync(path.join(checkoutDir, "node_modules", "node-pty", entry.path.slice("lib/node-pty/".length)))), entry.path).toBe(true);
    }
    expect(entries.filter((entry) => entry.executable).map((entry) => entry.path)).toEqual(["lib/node-pty/prebuilds/darwin-arm64/spawn-helper"]);
    expect(contract.descriptor.vendored.find((vendored) => vendored.name === "node-pty")?.entry).toBe("lib/node-pty/lib/index.js");
  });

  it("vendors the ws files as byte-identical copies of the locked installation, with the rewritten import reaching them", async () => {
    const { candidate } = await stage();
    for (const entry of inventoryEntries(contract.inventory).filter((candidateEntry) => candidateEntry.path.startsWith("lib/ws/"))) {
      expect(candidate.files.get(entry.path)?.equals(readFileSync(path.join(checkoutDir, "node_modules", "ws", entry.path.slice("lib/ws/".length))))).toBe(true);
    }
    expect(candidate.files.get("lib/studio/dist/server/channel.js")?.toString("utf8")).toContain('import("../../../ws/wrapper.mjs")');
    expect(candidate.files.get("lib/studio/dist/server/channel.js")?.toString("utf8")).not.toMatch(/from "ws"|import\("ws"\)/);
    expect(candidate.files.get("THIRD-PARTY-NOTICES.md")?.equals(readFileSync(path.join(checkoutDir, "THIRD-PARTY-NOTICES.md")))).toBe(true);
  });

  it("packs the executable and the vendored spawn helper at 0755, the rest at 0644, with the generated package.json and the governed copies", async () => {
    const { candidate, bytes } = await stage();
    const entries = readArchive(bytes);
    const modes = new Map(entries.map((entry) => [entry.path, entry.mode]));
    expect(modes.get("package/bin/rdd.js")).toBe(0o755);
    expect([...modes].filter(([, mode]) => mode !== 0o644 && mode !== 0o755)).toEqual([]);
    expect(entries.filter((entry) => (entry.mode & 0o111) !== 0).map((entry) => entry.path).sort()).toEqual(["package/bin/rdd.js", "package/lib/node-pty/prebuilds/darwin-arm64/spawn-helper"]);
    const packed = entries.find((entry) => entry.path === "package/package.json")?.content.toString("utf8");
    expect(packed).toBe(generatePackageJson(contract.descriptor, TOOLKIT_VERSION, "^20.19.0 || >=22.12.0"));
    expect(candidate.files.get("LICENSE")?.equals(source("LICENSE") as Buffer)).toBe(true);
    expect(candidate.files.get("README.md")?.equals(source("README.md") as Buffer)).toBe(true);
    expect(entries.some((entry) => entry.path.endsWith(".d.ts") || entry.path.endsWith(".map"))).toBe(false);
  });

  it("gives the same files for both kinds of build, apart from package.json (Story v3.1/006, IT-3, AC-007)", async () => {
    const { candidate: test } = await stage();
    const publication = await stageCandidate({ repository: checkoutDir, contract, stagingDirectory: tempDir(), contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract"), kind: "publication" });
    const names = [...test.files.keys()].sort();
    expect([...publication.files.keys()].sort()).toEqual(names);
    expect(names.filter((name) => !(publication.files.get(name) as Buffer).equals(test.files.get(name) as Buffer))).toEqual(["package.json"]);
    expect(publication.tarballName).toBe(test.tarballName);
    const report = verify(readFileSync(publication.tarballPath), publication.sha256);
    expect(report).toMatchObject({ ok: true, kind: "publication" });
    expect(verify(readFileSync(test.tarballPath), test.sha256)).toMatchObject({ ok: true, kind: "test" });
  });

  it("writes only inside its staging directory and never touches the shared build output", async () => {
    const dist = path.join(checkoutDir, "apps", "cli", "dist", "main.js");
    const before = statSync(dist).mtimeMs;
    const { staging } = await stage();
    expect(readdirSync(staging).sort()).toEqual(["npm-env", "out", "package"]);
    expect(statSync(dist).mtimeMs).toBe(before);
  });

  it("is rejected by the verification when a module the contract does not declare is added (the stale-canary case)", async () => {
    const staging = tempDir();
    const candidate = await stageCandidate({
      repository: checkoutDir,
      contract,
      stagingDirectory: staging,
      contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract"),
      hooks: { modifyPackage: (files) => void files.set("dist/stale-canary.js", Buffer.from("export {};\n")) },
    });
    const report = verify(readFileSync(candidate.tarballPath), candidate.sha256);
    expect(report.ok).toBe(false);
    expect(report.steps.find((step) => step.id === "inventory")?.findings.map((finding) => `${finding.code} ${finding.path ?? ""}`)).toContain("unexpected dist/stale-canary.js");
  });

  it("stages a prebuilt file set without emission (the test-only hook the publication tests use)", async () => {
    const { candidate } = await stage();
    const staging = tempDir();
    const prebuilt = await stageCandidate({
      repository: checkoutDir,
      contract,
      stagingDirectory: staging,
      contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract"),
      hooks: { prebuilt: () => candidate.files },
    });
    expect(prebuilt.sha256).toBe(candidate.sha256);
    expect(prebuilt.closure).toBeUndefined();
  });

  it("refuses a module graph that breaks the contract before anything is archived", async () => {
    const staging = tempDir();
    const broken: Contract = { ...contract, descriptor: { ...contract.descriptor, omittedTypeOnlyModules: [] } };
    await expect(stageCandidate({ repository: checkoutDir, contract: broken, stagingDirectory: staging, contractDirectory: path.join(checkoutDir, "tools", "distribution", "contract") })).rejects.toThrow(/module graph/);
    expect(readdirSync(staging)).toEqual([]);
  });
});

describe("plain files of a new component are accepted when declared and rejected when not, with no change to the logic (AC-023)", () => {
  const extended: Contract = {
    ...contract,
    inventory: { components: [...contract.inventory.components, { name: "synthetic", summary: "a synthetic component of plain files", entries: [{ path: "lib/synthetic/assets/a.txt", type: "file", executable: false }] }] },
  };

  it("accepts the declared file and rejects an undeclared one", async () => {
    const good = archiveOf([...validSpecs(), { path: "package/lib/synthetic/assets/a.txt", content: "plain" }]);
    expect(verifyArchive(good, { contract: extended }).ok).toBe(true);
    const bad = archiveOf([...validSpecs(), { path: "package/lib/synthetic/assets/a.txt", content: "plain" }, { path: "package/lib/synthetic/assets/b.txt", content: "undeclared" }]);
    const report = verifyArchive(bad, { contract: extended });
    expect(report.ok).toBe(false);
    expect(codesOf(report, "inventory")).toEqual(["unexpected"]);
  });

  it("fails the declared file's component when its file is absent", async () => {
    expect(codesOf(verifyArchive(archiveOf(validSpecs()), { contract: extended }), "inventory")).toEqual(["missing"]);
  });
});
