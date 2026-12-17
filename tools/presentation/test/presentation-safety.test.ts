import { describe, expect, it } from "vitest";
import { packageProblems } from "../src/safety.js";
import { readTarball } from "../src/tar.js";
import { makeTarball, type Entry } from "./support/tar.js";

// Story v3/005, Slice 8 (FR-049, AC-045; GT-R4): the safety rules of the presentation package, with one crafted unsafe tarball per rule.

const NAME = "@rdd-toolkit/presentation";
const expected = { name: NAME, version: "1.0.0", kind: "presentation" as const };

const manifest = (change: Record<string, unknown> = {}): string =>
  JSON.stringify({ name: NAME, version: "1.0.0", license: "MIT", type: "module", private: true, exports: { "./appearance": "./dist/appearance/index.js" }, peerDependencies: { react: "^19.0.0", "react-dom": "^19.0.0" }, ...change });

const NOTICES = "# Third-party notices\n\nNone.\n";

function entries(options: { pkg?: string; extra?: Entry[]; without?: string; notices?: string } = {}): Entry[] {
  return [
    { path: "package/package.json", data: options.pkg ?? manifest() },
    { path: "package/rdd-artifact.json", data: JSON.stringify({ package: NAME, version: "1.0.0", producedBy: { release: "presentation-1", commit: "a".repeat(40) }, contracts: { appearance: 1, snapshot: 1, components: 1 } }) },
    { path: "package/CONTRACTS.md", data: "# Contracts\n" },
    { path: "package/LICENSE", data: "MIT License\n" },
    { path: "package/THIRD-PARTY-NOTICES.md", data: options.notices ?? NOTICES },
    { path: "package/dist/appearance/index.js", data: "export const x = 1;\n" },
    { path: "package/dist/appearance/index.d.ts", data: "export declare const x = 1;\n" },
    { path: "package/dist/appearance/base-palette.css", data: ":root { --rdd-x: #ffffff; }\n" },
    ...(options.extra ?? []),
  ].filter((entry) => entry.path !== options.without);
}
const problemsOf = (list: Entry[]): string[] => packageProblems("x.tgz", readTarball(makeTarball(list)), expected);
const file = (path: string, data = ""): Entry[] => entries({ extra: [{ path, data }] });
const pkg = (change: Record<string, unknown>): Entry[] => entries({ pkg: manifest(change) });

describe("presentation package safety on crafted tarballs (GT-R4)", () => {
  it("accepts a well-formed package, with its React peers and its stylesheet", () => {
    expect(problemsOf(entries())).toEqual([]);
  });

  it("accepts the Markdown, CodeMirror and Lezer dependencies at exact versions, each listed in the notices", () => {
    const dependencies = { micromark: "4.0.3", "mdast-util-gfm-table": "2.0.1", "micromark-extension-gfm-table": "2.1.2", "@codemirror/view": "6.44.2", "@lezer/highlight": "1.2.5" };
    expect(problemsOf(entries({ pkg: manifest({ dependencies }), notices: Object.entries(dependencies).map(([name, version]) => `- \`${name}\` ${version}, MIT`).join("\n") }))).toEqual([]);
  });

  it.each<[string, Entry[], RegExp]>([
    // the allowed file set
    ["a source file", file("package/src/index.ts"), /package\/src\/index\.ts: not part of the presentation package/],
    ["a test file", file("package/test/a.test.js"), /package\/test\/a\.test\.js: not part of the presentation package/],
    ["a source map", file("package/dist/appearance/index.js.map", "{}"), /index\.js\.map: not part of the presentation package/],
    ["a build script", file("package/scripts/build.mjs"), /scripts\/build\.mjs: not part of the presentation package/],
    ["another document", file("package/NOTES.md", "notes"), /NOTES\.md: not part of the presentation package/],
    ["JSON inside dist", file("package/dist/data.json", "{}"), /dist\/data\.json: not part of the presentation package/],
    // entries that are not regular files inside package/
    ["an entry outside package/", file("other/x.js"), /outside package\//],
    ["a parent segment", file("package/dist/../../x.js"), /outside package\//],
    ["a symbolic link", entries({ extra: [{ path: "package/dist/link.js", type: "2", linkname: "/etc/passwd" }] }), /a symlink/],
    ["a hard link", entries({ extra: [{ path: "package/dist/hard.js", type: "1", linkname: "package/dist/appearance/index.js" }] }), /a hardlink/],
    ["a device", entries({ extra: [{ path: "package/dist/dev", type: "3" }] }), /a other/],
    // required files
    ["no license", entries({ without: "package/LICENSE" }), /no package\/LICENSE/],
    ["no notices", entries({ without: "package/THIRD-PARTY-NOTICES.md" }), /no package\/THIRD-PARTY-NOTICES\.md/],
    ["no contract document", entries({ without: "package/CONTRACTS.md" }), /no package\/CONTRACTS\.md/],
    ["no identity file", entries({ without: "package/rdd-artifact.json" }), /no package\/rdd-artifact\.json/],
    ["no package.json", entries({ without: "package/package.json" }), /no package\/package\.json/],
    // peers
    ["a peer outside React", pkg({ peerDependencies: { react: "^19.0.0", vue: "^3.0.0" } }), /peer dependency vue; only react and react-dom may be peers/],
    ["optional dependencies", pkg({ optionalDependencies: { micromark: "4.0.3" } }), /has optionalDependencies/],
    // dependencies
    ["a range dependency", entries({ pkg: manifest({ dependencies: { micromark: "^4.0.3" } }), notices: "`micromark`" }), /dependency micromark is not an exact version/],
    ["a tag as a dependency version", entries({ pkg: manifest({ dependencies: { micromark: "latest" } }), notices: "`micromark`" }), /dependency micromark is not an exact version/],
    ["a dependency outside the approved set", entries({ pkg: manifest({ dependencies: { lodash: "4.17.21" } }), notices: "`lodash`" }), /dependency lodash is not one the presentation package may declare/],
    ["a terminal emulator as a dependency", entries({ pkg: manifest({ dependencies: { "@xterm/xterm": "6.0.0" } }), notices: "`@xterm/xterm`" }), /dependency @xterm\/xterm is not one the presentation package may declare/],
    ["a dependency the notices do not list", pkg({ dependencies: { micromark: "4.0.3" } }), /THIRD-PARTY-NOTICES\.md: does not list the dependency micromark/],
    // what npm would run or link
    ["a lifecycle script", pkg({ scripts: { postinstall: "x" } }), /has scripts \(including lifecycle scripts\)/],
    ["any script", pkg({ scripts: { build: "x" } }), /has scripts/],
    ["a bin", pkg({ bin: { x: "dist/appearance/index.js" } }), /has bin/],
    ["bundleDependencies", pkg({ bundleDependencies: ["micromark"] }), /has bundleDependencies/],
    ["bundledDependencies", pkg({ bundledDependencies: ["micromark"] }), /has bundleDependencies/],
    // identity
    ["a public package", pkg({ private: false }), /not private/],
    ["another name", pkg({ name: "@rdd-toolkit/other" }), /names @rdd-toolkit\/other/],
    ["another version", pkg({ version: "1.0.1" }), /names @rdd-toolkit\/presentation@1\.0\.1/],
    // privacy
    ["an absolute local path", file("package/dist/p.js", `// ${["", "Users", "someone", "project"].join("/")}`), /an absolute local path/],
    ["an e-mail address", file("package/dist/e.js", "// someone@example.com"), /an e-mail address/],
    ["a credential", file("package/dist/k.css", "/* ghp_abcdefghijklmnopqrstuvwxyz123456 */"), /a credential/],
  ])("refuses %s", (_name, list, message) => {
    expect(problemsOf(list).join("\n")).toMatch(message);
  });
});

describe("the rules are the presentation package's", () => {
  const other = { name: "@rdd-toolkit/public-documentation", version: "1.0.0" };
  const list = [
    { path: "package/package.json", data: JSON.stringify({ ...other, private: true, peerDependencies: { react: "^19.0.0" } }) },
    { path: "package/rdd-artifact.json", data: "{}" },
  ];

  it("the Documentation package still may not declare peers", () => {
    expect(packageProblems("x.tgz", readTarball(makeTarball(list)), { ...other, kind: "documentation" })).toEqual(["x.tgz package/package.json: has peerDependencies"]);
  });
});
