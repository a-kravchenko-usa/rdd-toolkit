import { describe, expect, it } from "vitest";
import { REQUIRED_POLICIES, parsePolicy } from "../src/contract.js";
import { checkPolicies, looksNative } from "../src/policy.js";
import { readArchive } from "../src/tar.js";
import { archiveOf, codesOf, contract, jsonOf, replaceSpec, validPackageJson, validSpecs, verifyArchive } from "./support/fixture.js";

function policiesFor(specs: ReturnType<typeof validSpecs>, packageJson: unknown = validPackageJson(), allow: Record<string, string[]> = {}) {
  const entries = readArchive(archiveOf(specs).bytes);
  const policies = contract.policy.map((policy) => ({ ...policy, allow: allow[policy.id] ?? policy.allow }));
  return checkPolicies(entries, packageJson, policies);
}

const ELF = Buffer.concat([Buffer.from([0x7f, 0x45, 0x4c, 0x46]), Buffer.alloc(60)]);
const MACH_O = Buffer.concat([Buffer.from([0xcf, 0xfa, 0xed, 0xfe]), Buffer.alloc(60)]);
const UNIVERSAL = Buffer.concat([Buffer.from([0xca, 0xfe, 0xba, 0xbe]), Buffer.alloc(60)]);
function portableExecutable(): Buffer {
  const bytes = Buffer.alloc(0x100);
  bytes.write("MZ", 0, "latin1");
  bytes.writeUInt32LE(0x80, 0x3c);
  bytes.write("PE\0\0", 0x80, "latin1");
  return bytes;
}

describe("the named policies (FR-023, plan §4.4)", () => {
  it("declares exactly the five policies: two with an empty allow list, two that allow exactly the four files of the approved node-pty prebuilds: darwin-arm64 (Story v2/004, PD-2) and linux-arm64 and linux-x64 (Story v2.2/004, D-2), and the one that allows the approved third-party components (Story v2/002, PA-1)", () => {
    expect(contract.policy.map((policy) => policy.id).sort()).toEqual([...REQUIRED_POLICIES].sort());
    const nativeFiles = ["lib/node-pty/prebuilds/darwin-arm64/pty.node", "lib/node-pty/prebuilds/darwin-arm64/spawn-helper", "lib/node-pty/prebuilds/linux-arm64/pty.node", "lib/node-pty/prebuilds/linux-x64/pty.node"];
    for (const policy of contract.policy.filter((candidate) => ["no-runtime-dependencies", "no-install-scripts"].includes(candidate.id))) expect(policy.allow, policy.id).toEqual([]);
    for (const policy of contract.policy.filter((candidate) => ["no-native-modules", "no-platform-specific-artifacts"].includes(candidate.id))) expect(policy.allow, policy.id).toEqual(nativeFiles);
    // Story v2/005, gate PA-1 (2026-12-09): the eleven of the earlier gates, then the 64 packages the page now bundles (CodeMirror 6, the Lezer parsers, micromark and mdast).
    const allowed = contract.policy.find((policy) => policy.id === "vendored-third-party-code")?.allow ?? [];
    expect(allowed.slice(0, 11)).toEqual(["ws@8.23.1", "node-pty@1.2.0-beta.19", "react@19.3.1", "react-dom@19.3.1", "scheduler@0.28.0", "@xterm/headless@6.0.0", "@xterm/addon-serialize@0.14.0", "@xterm/addon-unicode11@0.9.0", "@xterm/xterm@6.0.0", "@xterm/addon-fit@0.11.0", "@xterm/addon-web-links@0.12.0"]);
    expect(allowed).toHaveLength(75);
    expect(new Set(allowed).size).toBe(75);
    for (const token of allowed.slice(11)) expect(token, token).toMatch(/^(@codemirror\/|@lezer\/|@marijn\/|mdast-util-|micromark|unist-util-|ccount@|character-entities@|crelt@|decode-named-character-reference@|devlop@|escape-string-regexp@|style-mod@|w3c-keyname@)/);
  });

  it("passes a correct distribution", () => {
    expect(policiesFor(validSpecs())).toEqual([]);
  });

  it.each([
    ["a dependency", { dependencies: { "left-pad": "1.0.0" } }, "no-runtime-dependencies"],
    ["a peer dependency", { peerDependencies: { x: "1" } }, "no-runtime-dependencies"],
    ["an optional dependency", { optionalDependencies: { x: "1" } }, "no-runtime-dependencies"],
    ["a development dependency", { devDependencies: { x: "1" } }, "no-runtime-dependencies"],
    ["bundled dependencies", { bundledDependencies: ["x"] }, "no-runtime-dependencies"],
    ["an os restriction", { os: ["darwin"] }, "no-platform-specific-artifacts"],
    ["a cpu restriction", { cpu: ["arm64"] }, "no-platform-specific-artifacts"],
    ["a libc restriction", { libc: ["glibc"] }, "no-platform-specific-artifacts"],
    ["a gypfile", { gypfile: true }, "no-native-modules"],
    ["a postinstall script", { scripts: { postinstall: "node x.js" } }, "no-install-scripts"],
    ["a prepare script", { scripts: { prepare: "tsc" } }, "no-install-scripts"],
  ])("fails on %s", (_name, extra, policy) => {
    const findings = policiesFor(validSpecs(), { ...validPackageJson(), ...extra });
    expect(findings.map((finding) => finding.code)).toEqual([`policy-${policy}`]);
    expect(findings[0]?.path).toBe("package.json");
  });

  it.each([
    ["a .node file", { path: "package/dist/addon.node", content: "x" }, "no-native-modules"],
    ["a shared library by name", { path: "package/dist/lib.dylib", content: "x" }, "no-native-modules"],
    ["binding.gyp", { path: "package/binding.gyp", content: "{}" }, "no-native-modules"],
    ["an ELF binary under a plain name", { path: "package/dist/tool", content: ELF }, "no-native-modules"],
    ["a Mach-O binary", { path: "package/dist/tool2", content: MACH_O }, "no-native-modules"],
    ["a universal Mach-O binary", { path: "package/dist/tool3", content: UNIVERSAL }, "no-native-modules"],
    ["a Windows PE binary", { path: "package/dist/tool4", content: portableExecutable() }, "no-native-modules"],
    ["a darwin directory", { path: "package/dist/darwin/a.js", content: "x" }, "no-platform-specific-artifacts"],
    ["an arm64 file", { path: "package/dist/arm64.js", content: "x" }, "no-platform-specific-artifacts"],
    ["a prebuilds directory", { path: "package/prebuilds/x.js", content: "x" }, "no-platform-specific-artifacts"],
  ])("fails on %s", (_name, extra, policy) => {
    const findings = policiesFor([...validSpecs(), extra]);
    expect(findings.map((finding) => finding.code)).toContain(`policy-${policy}`);
  });

  it("is satisfied only by an explicit change of the policy: a listed token passes, an unlisted one still fails", () => {
    const withDependency = { ...validPackageJson(), dependencies: { "left-pad": "1.0.0" } };
    expect(policiesFor(validSpecs(), withDependency, { "no-runtime-dependencies": ["left-pad"] })).toEqual([]);
    expect(policiesFor(validSpecs(), withDependency, { "no-runtime-dependencies": ["right-pad"] })).toHaveLength(1);
    const withScript = { ...validPackageJson(), scripts: { postinstall: "x" } };
    expect(policiesFor(validSpecs(), withScript, { "no-install-scripts": ["postinstall"] })).toEqual([]);
  });

  it("recognizes native headers and nothing else", () => {
    expect(looksNative(ELF)).toBe(true);
    expect(looksNative(MACH_O)).toBe(true);
    expect(looksNative(portableExecutable())).toBe(true);
    expect(looksNative(Buffer.from("export {};\n"))).toBe(false);
    expect(looksNative(Buffer.from("MZ is just text, with no PE header behind it".padEnd(0x100, " ")))).toBe(false);
    expect(looksNative(Buffer.alloc(0))).toBe(false);
  });

  it("ends verification at the policy step on a whole archive", () => {
    const withScript = replaceSpec(validSpecs(), "package.json", { content: `${JSON.stringify({ ...jsonOf(Buffer.from(JSON.stringify(validPackageJson()))), scripts: { postinstall: "x" } })}\n` });
    const report = verifyArchive(archiveOf(withScript));
    expect(report.ok).toBe(false);
    expect(codesOf(report, "exclusions-and-policy")).toEqual(["policy-no-install-scripts"]);
    expect(report.notRun).toEqual(["scan", "identity", "methodology", "closure"]);
  });

  it("rejects a policy file that lacks a policy or repeats one", () => {
    const base = { format: 1, policies: contract.policy };
    expect(() => parsePolicy(JSON.stringify({ ...base, policies: contract.policy.slice(1) }))).toThrow(/missing/);
    expect(() => parsePolicy(JSON.stringify({ ...base, policies: [...contract.policy, contract.policy[0]] }))).toThrow(/twice/);
  });
});
