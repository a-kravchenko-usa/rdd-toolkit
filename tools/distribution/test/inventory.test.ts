import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { compareDescriptorWithInventory, compareInventory } from "../src/inventory.js";
import { inventoryEntries, parseInventory } from "../src/contract.js";
import { manifestRecords, readBundledManifest } from "../src/methodology.js";
import { readArchive } from "../src/tar.js";
import { archiveOf, codesOf, contract, replaceSpec, source, validSpecs, verifyArchive, withoutSpec } from "./support/fixture.js";
import type { EntrySpec } from "./support/archive-writer.js";

const contractDir = path.resolve(import.meta.dirname, "..", "contract");

function compare(specs: readonly EntrySpec[]) {
  const entries = readArchive(archiveOf(specs).bytes);
  const bundled = readBundledManifest(entries, contract.descriptor);
  return compareInventory(entries, contract.inventory, { source, manifestRecord: manifestRecords(bundled.manifest, contract.descriptor) });
}

const found = (specs: readonly EntrySpec[], code: string) => compare(specs).filter((finding) => finding.code === code);

describe("the inventory contract as authored (FR-007, plan §4.2 and F-9)", () => {
  const entries = inventoryEntries(contract.inventory);

  it("declares the 293 entries the plans and the approved gates derive (the first npm publication adds the repository README; Story v2.2/005 adds the launcher's Studio server modules, the first being Stop's; Story v3/002 adds three: the Codex adapter, the completion of an integration in Core and its CLI output; Story v2/003 adds nine observation modules; Story v2/004 adds nine vendored node-pty files (Story v2.2/004 adds two more: the linux-arm64 and linux-x64 native modules; and three first-party modules: Core's `linux-file-system`, Studio's `flock` and `peer`), and at gate PA-1 fourteen first-party terminal modules and seven vendored xterm.js files; Story v2/005 at gate PA-1 adds thirteen first-party document modules: one in Core, nine in the Studio server and three shared with the page; Story v2/006 adds six first-party record-contract modules: four in Core and two in the methodology package; Story v2/010 adds five first-party modules of the command dispatch: three in the Studio server and two shared with the page; Story v2/011 adds six first-party modules of Working Tree Review: five in the Studio server and one shared with the page, and two of Knowledge Search: one in the Studio server and one shared; Story v2/013 adds one first-party module in Core, the initial version; Story v3/005 (TD-1) adds the first-party modules of the browser-safe entries: five in Core, two in the methodology package and five in the agents package, and relocates three shared modules from the Studio server, two to Core and one to the agents package), by component; later: the five Story v3/006 reporting modules (two in the agents package, three in the Studio server) are declared independently of that Story (Issue Q-045), and Story v3/010 adds the one methodology resource of the rename-version Skill; Story v2.1/011 adds the first-party modules of image attachments in the Studio server (six at slice 2, four at slice 3: three in the server and one shared with the page); Story v2.4/005 adds the image check of the document server and the image formats shared with attachments; Story v3.1/004 adds the two Superstory Skills of methodology 3.1.0; Story v3.1/007 adds the script of Studio's page that sets the theme before the first picture; Story v3.1.1/003 adds four modules of terminal activity in the Studio server; Story v3.2/002 adds five first-party modules of the page's mode: four in the Studio server, one of them the file mechanism that it shares with the theme, and one shared with the page)", () => {
    expect(entries).toHaveLength(293);
    const sizes = Object.fromEntries(contract.inventory.components.map((component) => [component.name, component.entries.length]));
    expect(sizes).toEqual({ cli: 24, core: 55, agents: 16, schemas: 2, studio: 121, ws: 17, "node-pty": 11, "xterm-headless": 2, "xterm-addon-serialize": 2, "xterm-addon-unicode11": 3, methodology: 34, documentation: 1, "package-metadata-and-legal": 5 });
  });

  it("has one executable root, which is the descriptor's one bin target, and one admitted verification root with its reason", () => {
    const roots = entries.filter((entry) => entry.role === "executable-root");
    expect(roots.map((entry) => entry.path)).toEqual(Object.values(contract.descriptor.package.bin));
    expect(roots[0]?.executable).toBe(true);
    const verification = entries.filter((entry) => entry.role === "verification-root");
    expect(verification.map((entry) => entry.path)).toEqual(["dist/index.js"]);
    expect(verification[0]?.reason).toMatch(/runMain/);
    expect(entries.filter((entry) => entry.executable).map((entry) => entry.path)).toEqual(["bin/rdd.js", "lib/node-pty/prebuilds/darwin-arm64/spawn-helper"]);
  });

  it("holds no path of the presentation package, which is bundled into the page and never shipped beside it (Story v3/005, FR-001, FR-054)", () => {
    const paths = entries.map((entry) => entry.path);
    expect(paths.filter((candidate) => /presentation/i.test(candidate))).toEqual([]);
    expect(JSON.stringify(contract.inventory)).not.toContain("@rdd-toolkit/presentation");
  });

  it("omits exactly the four type-only modules and declares none of them", () => {
    expect(contract.descriptor.omittedTypeOnlyModules).toHaveLength(4);
    const paths = new Set(entries.map((entry) => entry.path));
    for (const omitted of contract.descriptor.omittedTypeOnlyModules) expect(paths.has(omitted), omitted).toBe(false);
  });

  it("ships the repository README, whose relative links and images name repository files, and whose picture sources are absolute (npm resolves the former against `repository`, not the latter)", () => {
    expect(entries.find((entry) => entry.path === "README.md")?.governedBy).toEqual({ source: "README.md" });
    const readme = (source("README.md") as Buffer).toString("utf8");
    const targets = [...readme.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)].map((match) => match[1] ?? match[2] ?? "");
    const relative = targets.filter((target) => !target.startsWith("https://") && !target.startsWith("#"));
    expect(relative.length).toBeGreaterThan(0);
    expect(relative.filter((target) => source(target.split("#")[0] ?? "") === undefined)).toEqual([]);
    const pictureSources = [...readme.matchAll(/srcset="([^"]+)"/g)].map((match) => match[1] ?? "");
    expect(pictureSources.length).toBeGreaterThan(0);
    expect(pictureSources.filter((target) => !target.startsWith("https://"))).toEqual([]);
  });

  it("agrees with the descriptor's inclusion list", () => {
    expect(compareDescriptorWithInventory(contract.descriptor, contract.inventory)).toEqual([]);
  });

  it("matches a correct archive exactly", () => {
    expect(compare(validSpecs())).toEqual([]);
  });
});

describe("the comparison fails on every difference and names the path (AC-007)", () => {
  const specs = validSpecs();

  it("reports an unexpected entry", () => {
    expect(found([...specs, { path: "package/dist/stale-canary.js", content: "x" }], "unexpected").map((f) => f.path)).toEqual(["dist/stale-canary.js"]);
  });

  it("reports a missing entry", () => {
    expect(found(withoutSpec(specs, "dist/help.js"), "missing").map((f) => f.path)).toEqual(["dist/help.js"]);
  });

  it("reports a duplicate entry when given duplicate entries directly", () => {
    const entries = readArchive(archiveOf(specs).bytes);
    const doubled = [...entries, entries.find((entry) => entry.path === "package/LICENSE") as (typeof entries)[number]];
    const findings = compareInventory(doubled, contract.inventory, { source, manifestRecord: () => undefined }).filter((f) => f.code === "duplicate");
    expect(findings.map((f) => f.path)).toEqual(["LICENSE"]);
  });

  it("reports a wrong executable bit and a wrong mode", () => {
    expect(found(replaceSpec(specs, "bin/rdd.js", { mode: 0o644 }), "executable").map((f) => f.path)).toEqual(["bin/rdd.js"]);
    expect(found(replaceSpec(specs, "dist/help.js", { mode: 0o755 }), "executable").map((f) => f.path)).toEqual(["dist/help.js"]);
    expect(found(replaceSpec(specs, "dist/help.js", { mode: 0o600 }), "mode").map((f) => f.path)).toEqual(["dist/help.js"]);
  });

  it("reports an entry that is not a regular file", () => {
    expect(found(replaceSpec(specs, "dist/help.js", { type: "2", linkname: "x" }), "type").map((f) => f.path)).toEqual(["dist/help.js"]);
  });

  it("reports bytes that differ from the governing source", () => {
    expect(found(replaceSpec(specs, "LICENSE", { content: "not the license" }), "governed-content").map((f) => f.path)).toEqual(["LICENSE"]);
    expect(found(replaceSpec(specs, "bin/rdd.js", { content: "#!/usr/bin/env node\n" }), "governed-content").map((f) => f.path)).toEqual(["bin/rdd.js"]);
  });

  it("reports a methodology resource that differs from its manifest record", () => {
    const resource = (contract.inventory.components.find((component) => component.name === "methodology")?.entries ?? []).find((entry) => "manifest" in (entry.governedBy ?? {}));
    expect(resource).toBeDefined();
    const changed = found(replaceSpec(specs, resource?.path ?? "", { content: "changed resource bytes" }), "governed-content");
    expect(changed.map((f) => f.path)).toEqual([resource?.path]);
  });

  it("reports resources that have no record when the bundled manifest is invalid", () => {
    const manifestPath = contract.descriptor.methodology.packedManifest;
    const findings = compare(replaceSpec(specs, manifestPath, { content: "{ not json" }));
    expect(findings.filter((f) => f.code === "manifest-record-missing")).toHaveLength(20);
  });
});

describe("the inclusion configuration and the inventory are two declarations that must agree (AC-007)", () => {
  it("fails when the descriptor omits a directory the inventory declares", () => {
    const smaller = { ...contract.descriptor, package: { ...contract.descriptor.package, files: contract.descriptor.package.files.filter((item) => item !== "lib") } };
    const codes = compareDescriptorWithInventory(smaller, contract.inventory).map((f) => f.code);
    expect(codes).toContain("files-not-covered");
  });

  it("fails when the descriptor lists something the inventory does not declare", () => {
    const larger = { ...contract.descriptor, package: { ...contract.descriptor.package, files: [...contract.descriptor.package.files, "extra"] } };
    expect(compareDescriptorWithInventory(larger, contract.inventory)).toEqual([expect.objectContaining({ code: "files-matches-nothing", path: "extra" })]);
  });

  it("fails when the inventory alone gains an entry the descriptor does not cover", () => {
    const text = readFileSync(path.join(contractDir, "inventory.json"), "utf8");
    const changed = parseInventory(text.replace('"path": "package.json"', '"path": "other/package.json"'));
    expect(compareDescriptorWithInventory(contract.descriptor, changed).map((f) => f.code)).toEqual(expect.arrayContaining(["files-not-covered", "missing"]));
  });

  it("fails verification when the descriptor's files differ from the archive's package.json, or the inventory differs from the archive", () => {
    const built = archiveOf(validSpecs());
    const otherDescriptor = { ...contract, descriptor: { ...contract.descriptor, package: { ...contract.descriptor.package, files: ["LICENSE", "PLATFORMS.md", "bin", "dist", "lib", "extra"] } } };
    expect(verifyArchive(built, { contract: otherDescriptor }).ok).toBe(false);
    const smallerInventory = { ...contract, inventory: { components: contract.inventory.components.map((component) => ({ ...component, entries: component.entries.filter((entry) => entry.path !== "dist/help.js") })) } };
    const report = verifyArchive(built, { contract: smallerInventory });
    expect(report.ok).toBe(false);
    expect(codesOf(report, "inventory")).toContain("unexpected");
  });
});

describe("the inventory file is validated strictly", () => {
  const text = readFileSync(path.join(contractDir, "inventory.json"), "utf8");

  it.each([
    ["a duplicate path", text.replace('"path": "dist/help.js"', '"path": "dist/main.js"')],
    ["an unsafe path", text.replace('"path": "dist/help.js"', '"path": "../dist/help.js"')],
    ["a path with a backslash", text.replace('"path": "dist/help.js"', '"path": "dist\\\\help.js"')],
    ["an unknown field", text.replace('"path": "dist/help.js"', '"surprise": 1, "path": "dist/help.js"')],
    ["a type that is not file", text.replace('"path": "dist/help.js", "type": "file"', '"path": "dist/help.js", "type": "directory"')],
    ["no executable root", text.replace(', "role": "executable-root"', "")],
    ["a verification root without a reason", text.replace(/, "reason": "[^"]*"/, "")],
    ["another format", text.replace('"format": 1', '"format": 2')],
  ])("rejects %s", (_name, changed) => {
    expect(() => parseInventory(changed)).toThrow();
  });
});
