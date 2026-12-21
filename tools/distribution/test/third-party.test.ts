import { describe, expect, it } from "vitest";
import { analyzeClosure, isModulePath } from "../src/closure.js";
import { inventoryEntries } from "../src/contract.js";
import type { Contract } from "../src/contract.js";
import { packageOfModule } from "../src/page.js";
import { RewriteRefusal, rewriteSpecifiers } from "../src/rewrite.js";
import { PAGE_URL_IDENTIFIERS, checkPageOrigins, checkThirdParty, declaredTokens } from "../src/third-party.js";
import { readArchive } from "../src/tar.js";
import { archiveOf, codesOf, contract, replaceSpec, source, validSpecs, verifyArchive } from "./support/fixture.js";

// Story v2/002, slice 5: third-party code in the package (PD-3, policy vendored-third-party-code; gate PA-1).

const entriesOf = (specs = validSpecs()) => readArchive(archiveOf(specs).bytes);
const findings = (specs = validSpecs(), overrides: Partial<Contract> = {}) => checkThirdParty(entriesOf(specs), { ...contract, ...overrides }, source);
const withPolicy = (allow: string[]): Partial<Contract> => ({ policy: contract.policy.map((policy) => (policy.id === "vendored-third-party-code" ? { ...policy, allow } : policy)) });

describe("what the contract declares", () => {
  it("names exactly the third-party components of the approved gates (vendored ws, node-pty and three xterm.js packages; bundled react, react-dom, scheduler and four xterm.js packages, the unicode11 addon in both ways), all MIT", () => {
    // Story v2/005, slice 11 (gate PA-1, approved 2026-12-09): the page also bundles CodeMirror 6, the Lezer parsers and the micromark/mdast family
    // (64 packages, all MIT); the components of the earlier gates are unchanged.
    expect(declaredTokens(contract)).toEqual(expect.arrayContaining(["@xterm/addon-fit@0.11.0", "@xterm/addon-serialize@0.14.0", "@xterm/addon-unicode11@0.9.0", "@xterm/addon-unicode11@0.9.0", "@xterm/addon-web-links@0.12.0", "@xterm/headless@6.0.0", "@xterm/xterm@6.0.0", "node-pty@1.2.0-beta.19", "react-dom@19.3.1", "react@19.3.1", "scheduler@0.28.0", "ws@8.23.1"]));
    expect(declaredTokens(contract)).toHaveLength(76);
    expect(contract.descriptor.bundled).toHaveLength(71);
    expect(contract.descriptor.bundled.filter((component) => component.installedAt !== undefined).map((component) => `${component.name}@${component.version} at ${component.installedAt}`)).toEqual(["escape-string-regexp@5.0.0 at node_modules/mdast-util-find-and-replace/node_modules/escape-string-regexp"]);
    for (const component of [...contract.descriptor.vendored, ...contract.descriptor.bundled]) expect(component.license, component.name).toBe("MIT");
    expect(contract.descriptor.vendored.map((vendored) => vendored.specifier)).toEqual(["ws", "node-pty", "@xterm/headless", "@xterm/addon-serialize", "@xterm/addon-unicode11"]);
    expect(contract.descriptor.vendored[0]?.entry).toBe("lib/ws/wrapper.mjs");
  });

  it("vendors exactly the 17 ws files, each governed by the locked installation, and nothing of ws that is optional or native", () => {
    const ws = inventoryEntries(contract.inventory).filter((entry) => entry.path.startsWith("lib/ws/"));
    expect(ws).toHaveLength(17);
    for (const entry of ws) expect(entry.governedBy, entry.path).toEqual({ source: `node_modules/ws/${entry.path.slice("lib/ws/".length)}` });
    expect(ws.map((entry) => entry.path).filter((candidate) => /browser|README|bufferutil|utf-8-validate|\.node$/.test(candidate))).toEqual([]);
  });

  it("agrees with the lockfile and the installation on every version", () => {
    expect(findings()).toEqual([]);
  });
});

describe("the policy tokens", () => {
  it("fails when a shipped component is not allowed, and when an allowed one does not ship", () => {
    const [first, ...rest] = [...new Set(declaredTokens(contract))];
    expect(findings(validSpecs(), withPolicy(rest)).map((finding) => finding.message)).toEqual([`${first} ships but the policy does not allow it`]);
    expect(findings(validSpecs(), withPolicy([...(first === undefined ? [] : [first]), ...rest, "left-pad@1.3.0"])).map((finding) => finding.message)).toEqual(["left-pad@1.3.0 is allowed by the policy but the descriptor does not declare it"]);
  });

  it("fails when a declared version is not the locked and installed one", () => {
    const wrong = { ...contract.descriptor, vendored: contract.descriptor.vendored.map((vendored) => (vendored.name === "ws" ? { ...vendored, version: "8.0.0" } : vendored)) };
    const messages = findings(validSpecs(), { descriptor: wrong, ...withPolicy([...new Set(declaredTokens(contract))].map((token) => (token === "ws@8.23.1" ? "ws@8.0.0" : token))) }).map((finding) => finding.message);
    expect(messages).toContain("ws@8.0.0 is not the locked version (the lockfile has 8.23.1)");
    expect(messages).toContain("ws@8.0.0 is not the installed version");
    expect(messages.some((message) => message.startsWith("the vendored package at lib/ws is not ws@8.0.0"))).toBe(true);
  });

  it("fails when a component is not MIT-licensed", () => {
    const other = { ...contract.descriptor, bundled: contract.descriptor.bundled.map((bundled) => (bundled.name === "scheduler" ? { ...bundled, license: "GPL-3.0" } : bundled)) };
    expect(findings(validSpecs(), { descriptor: other }).map((finding) => finding.message)).toEqual(["scheduler@0.28.0 is not MIT-licensed"]);
  });

  it("fails when the vendored package inside the archive is not the declared one", () => {
    const specs = replaceSpec(validSpecs(), "lib/ws/package.json", { content: JSON.stringify({ name: "ws", version: "8.0.0" }) });
    expect(findings(specs).map((finding) => finding.message)).toEqual(["the vendored package at lib/ws is not ws@8.23.1"]);
  });
});

describe("the notices", () => {
  it("must be in the archive, name every component with its version, and contain every license text", () => {
    const without = validSpecs().filter((spec) => spec.path !== "package/THIRD-PARTY-NOTICES.md");
    expect(findings(without).map((finding) => finding.message)).toEqual(["THIRD-PARTY-NOTICES.md is not in the archive"]);
    const unnamed = replaceSpec(validSpecs(), "THIRD-PARTY-NOTICES.md", { content: "# Third-party notices\n\nMIT\n" });
    const messages = findings(unnamed).map((finding) => finding.message);
    for (const name of ["ws", "react", "react-dom", "scheduler"]) expect(messages).toContain(`the notices do not name ${name} ${name === "ws" ? "8.23.1" : name === "scheduler" ? "0.28.0" : "19.3.1"}`);
    for (const name of ["ws", "react", "react-dom", "scheduler"]) expect(messages).toContain(`the notices do not contain the license text of ${name}`);
  });

  it("notices every license text, and a notice that lacks one component's text names it", () => {
    const text = (source("THIRD-PARTY-NOTICES.md") as Buffer).toString("utf8");
    const license = (source("node_modules/ws/LICENSE") as Buffer).toString("utf8").trim();
    expect(text).toContain(license);
    const altered = replaceSpec(validSpecs(), "THIRD-PARTY-NOTICES.md", { content: text.replace(license, "Copyright (c) someone\n") });
    expect(findings(altered).map((finding) => finding.message)).toEqual(["the notices do not contain the license text of ws"]);
  });
});

describe("the xterm.js packages (gate PA-1, F-1): the license text of each, from where the project publishes it", () => {
  const notices = (): string => (source("THIRD-PARTY-NOTICES.md") as Buffer).toString("utf8");
  const licenseOf = (file: string): string => (source(file) as Buffer).toString("utf8").trim();

  it("reads the license of a package that publishes none from the project's own license file the contract names", () => {
    const sourceOf = (name: string): string | undefined => contract.descriptor.vendored.find((vendored) => vendored.name === name)?.licenseSource;
    expect(sourceOf("@xterm/headless")).toBe("node_modules/@xterm/xterm/LICENSE");
    expect(sourceOf("@xterm/addon-serialize")).toBe("node_modules/@xterm/xterm/LICENSE");
    expect(sourceOf("@xterm/addon-unicode11")).toBeUndefined();
    const bare = contract.descriptor.vendored.filter((vendored) => vendored.name.startsWith("@xterm/") && vendored.licenseSource === undefined);
    for (const vendored of bare) expect(source(`${vendored.source}/LICENSE`), vendored.name).toBeDefined();
  });

  it("reproduces each distinct license text with its own copyright notice, and a notice that lacks one names the package", () => {
    for (const file of ["node_modules/@xterm/xterm/LICENSE", "node_modules/@xterm/addon-fit/LICENSE", "node_modules/@xterm/addon-unicode11/LICENSE", "node_modules/@xterm/addon-web-links/LICENSE", "node_modules/node-addon-api/LICENSE.md"]) {
      expect(notices(), file).toContain(licenseOf(file));
    }
    const altered = replaceSpec(validSpecs(), "THIRD-PARTY-NOTICES.md", { content: notices().replace(licenseOf("node_modules/@xterm/xterm/LICENSE"), "Copyright (c) someone\n") });
    const messages = findings(altered).map((finding) => finding.message);
    expect(messages).toContain("the notices do not contain the license text of @xterm/headless");
    expect(messages).toContain("the notices do not contain the license text of @xterm/xterm");
  });

  it("states the upstream facts: where the project's license file is, and that two packages publish none", () => {
    expect(notices()).toContain("`@xterm/headless` and `@xterm/addon-serialize` publish none");
    expect(notices()).toContain("Copyright (c) 2019, The xterm.js authors");
    expect(notices()).toContain("Copyright (c) 2017, The xterm.js authors");
  });
});

describe("the page names no origin (D-3: only two inert identifier patterns are allowed)", () => {
  it("accepts the XML namespace identifiers and React's error link, and nothing else of that shape", () => {
    expect(PAGE_URL_IDENTIFIERS).toHaveLength(2);
    expect(checkPageOrigins("p.js", 'const a = "http://www.w3.org/2000/svg"; const b = `https://react.dev/errors/${1}`;')).toEqual([]);
    for (const text of ['x = "https://example.net/a"', 'x = "http://127.0.0.1:1/"', 'x = "https://react.dev/link/hooks"', 'x = "http://www.w3.orgx.net/"', "x = 'ws://example.net'.replace('ws', 'http') + 'https://cdn.example.net'"]) {
      expect(checkPageOrigins("p.js", text).map((finding) => finding.code), text).toContain("page-origin");
    }
  });

  it("accepts a bare scheme prefix and the bare word `@import` as a grammar token (gate PA-1, section 5), and refuses a prefix with anything after it", () => {
    for (const text of ['p = "https://"', "p = 'http://' + token", '{"@import":204,"@media":216}', 'a = "@import"', "k = [`@charset`,`@import`,`@keyframes`]", "k = ['@import','@media']", 'k = ["@import"]', '{__proto__:null,"@import":204}']) {
      expect(checkPageOrigins("p.js", text), text).toEqual([]);
    }
    for (const text of ['x = "https://example.org"', 'x = "http://x"', "x = 'https://evil.example/a.png'", 'a { background: url("https://evil.example/a.png") }', 'x = "http://localhost"']) {
      expect(checkPageOrigins("p.js", text).map((finding) => finding.code), text).toContain("page-origin");
    }
    for (const text of ['@import"x.css"', "@import 'x.css';", "@import url(x.css);", "@import url(https://x.example/a.css);", "@import `x.css`", 'css = "@import \'x.css\'"', "css = '@import url(x.css)'", "@import\n'x.css'"]) {
      expect(checkPageOrigins("p.css", text).map((finding) => finding.code), text).toContain("page-origin");
    }
    // A bare prefix beside a real address still reports the address (and only it).
    expect(checkPageOrigins("p.js", 'a = "https://"; b = "https://example.net/a"').map((finding) => finding.message)).toEqual([expect.stringContaining("https://example.net/a")]);
  });

  it("refuses a protocol-relative URL, an import by URL and importScripts", () => {
    for (const text of ['x = "//cdn.example.net/a.js"', "@import 'a.css';", "a { background: url(https://x.example/a.png) }", "importScripts('a.js')"]) {
      expect(checkPageOrigins("p.css", text).map((finding) => finding.code), text).toContain("page-origin");
    }
  });

  it("refuses every CALL of importScripts but not a mere read of the name (gate PA-1, F-2): xterm.js only tests whether it is a function", () => {
    expect(checkPageOrigins("p.js", 'const worker = typeof importScripts === "function"; self.importScripts;')).toEqual([]);
    for (const text of ["importScripts('a.js')", "importScripts ('a.js')", "self.importScripts('a.js')", "importScripts\n(\"a.js\")"]) {
      expect(checkPageOrigins("p.js", text).map((finding) => finding.code), text).toContain("page-origin");
    }
    // The refinement weakens no other rule: a network address in the same text is still refused.
    expect(checkPageOrigins("p.js", 'typeof importScripts === "function"; x = "https://example.net/a"').map((finding) => finding.code)).toEqual(["page-origin"]);
  });

  it("is checked on every page file of the archive, and only there", () => {
    const specs = replaceSpec(validSpecs(), "lib/studio/dist/page/assets/studio.js", { content: 'fetch("https://example.net/x")' });
    expect(findings(specs).map((finding) => finding.code)).toEqual(["page-origin"]);
    const report = verifyArchive(archiveOf(specs));
    expect(codesOf(report, "exclusions-and-policy")).toContain("page-origin");
    expect(report.ok).toBe(false);
  });
});

describe("the module graph and the rewrite with vendored code", () => {
  const entries = { studio: "lib/studio/dist/index.js" };
  const vendored = { ws: "lib/ws/wrapper.mjs" };
  const rewrite = (text: string, file = "lib/studio/dist/server/channel.js") => rewriteSpecifiers({ file, text, entries, scope: "@rdd-toolkit/", vendored });

  it("rewrites the declared vendored specifier, static or literal dynamic, to the relative path of its entry, and nothing else", () => {
    expect(rewrite('import { WebSocketServer } from "ws";\n')).toBe('import { WebSocketServer } from "../../../ws/wrapper.mjs";\n');
    expect(rewrite('const { A } = await import("ws");\n')).toBe('const { A } = await import("../../../ws/wrapper.mjs");\n');
    expect(rewrite('const text = "ws";\nimport x from "./a.js";\n')).toBe('const text = "ws";\nimport x from "./a.js";\n');
  });

  it("still refuses any other bare specifier, a prefix or suffix of the vendored one, and the vendored one when none is declared", () => {
    const refused = (text: string, map: Record<string, string> | null = vendored): string | undefined => {
      try {
        rewriteSpecifiers({ file: "lib/studio/dist/server/x.js", text, entries, scope: "@rdd-toolkit/", ...(map === null ? {} : { vendored: map }) });
      } catch (error) {
        if (error instanceof RewriteRefusal) return error.code;
        throw error;
      }
      return undefined;
    };
    for (const text of ['import "wss";\n', 'import "ws/lib/websocket.js";\n', 'import "bufferutil";\n', 'import "react";\n', 'import "@ws/x";\n']) expect(refused(text), text).toBe("bare-specifier");
    expect(refused('import "ws";\n', null)).toBe("bare-specifier");
    expect(refused('import "ws";\n', {})).toBe("bare-specifier");
  });

  it("treats the vendored entry as an opaque, declared target and refuses an import that resolves to anything else outside the modules", () => {
    const modules = new Map<string, string>([["bin/rdd.js", 'import "../dist/index.js";\n'], ["dist/index.js", 'import "../lib/studio/dist/index.js";\n'], ["lib/studio/dist/index.js", 'import "../../ws/wrapper.mjs";\n'], ["lib/studio/dist/server/types.js", "export {};\n"]]);
    const inventory = { components: [{ name: "x", summary: "x", entries: [{ path: "bin/rdd.js", type: "file" as const, executable: true, role: "executable-root" as const }, { path: "dist/index.js", type: "file" as const, executable: false }, { path: "lib/studio/dist/index.js", type: "file" as const, executable: false }] }] };
    const report = analyzeClosure({ modules: new Map([...modules].filter(([file]) => !file.endsWith("types.js"))), inventory, descriptor: { ...contract.descriptor, omittedTypeOnlyModules: [] }, phase: "archive" });
    expect(report.findings).toEqual([]);
    const lost = analyzeClosure({ modules: new Map([...modules].filter(([file]) => !file.endsWith("types.js"))), inventory, descriptor: { ...contract.descriptor, vendored: [], omittedTypeOnlyModules: [] }, phase: "archive" });
    expect(lost.findings.map((finding) => finding.code)).toEqual(["unresolved-import"]);
  });

  it("does not take the built page script, or vendored files, for modules of the graph", () => {
    expect(isModulePath("lib/studio/dist/page/assets/studio.js")).toBe(false);
    expect(isModulePath("lib/ws/lib/websocket.js")).toBe(false);
    expect(isModulePath("lib/ws/index.js")).toBe(false);
    expect(isModulePath("lib/studio/dist/server/run.js")).toBe(true);
    expect(isModulePath("lib/core/dist/index.js")).toBe(true);
  });
});

describe("the bundled packages are found by the modules of the bundle", () => {
  it("names the package of a node_modules module, scoped or not, and nothing for the Toolkit's own", () => {
    expect(packageOfModule("/r/node_modules/react-dom/cjs/react-dom.production.js")).toBe("react-dom");
    expect(packageOfModule("/r/node_modules/.pnpm/x/node_modules/@scope/pkg/index.js")).toBe("@scope/pkg");
    expect(packageOfModule("/r/apps/studio/src/page/App.tsx")).toBeUndefined();
  });
});
