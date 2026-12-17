import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { checkReleases } from "../src/check.js";
import { git, refusalOf } from "../src/git.js";
import { layoutOf } from "../src/paths.js";
import { repositoryRoot } from "../src/root.js";
import { packageProblems } from "../src/safety.js";
import { readTarball } from "../src/tar.js";
import { goodEntries, goodPackageJson, makeTarball } from "./support/tar.js";

const expected = { name: "@rdd-toolkit/public-documentation", version: "1.0.0", kind: "documentation" as const };
const problemsOf = (tarball: Buffer) => packageProblems("x.tgz", readTarball(tarball), expected);

describe("package safety and privacy on crafted tarballs (GT-R1)", () => {
  it("accepts a well-formed package", () => {
    expect(problemsOf(makeTarball(goodEntries()))).toEqual([]);
  });

  it.each<[string, Buffer, RegExp]>([
    ["an entry outside package/", makeTarball(goodEntries([{ path: "other/x.js", data: "" }])), /outside package\//],
    ["a parent segment", makeTarball(goodEntries([{ path: "package/../x.md", data: "" }])), /outside package\//],
    ["a symbolic link", makeTarball(goodEntries([{ path: "package/content/link.md", type: "2", linkname: "/etc/passwd" }])), /a symlink/],
    ["a hard link", makeTarball(goodEntries([{ path: "package/content/hard.md", type: "1", linkname: "package/content/a.md" }])), /a hardlink/],
    ["a device", makeTarball(goodEntries([{ path: "package/dev", type: "3" }])), /a other/],
    ["a test file", makeTarball(goodEntries([{ path: "package/test/a.test.js", data: "" }])), /not part of the Documentation package/],
    ["source declarations", makeTarball(goodEntries([{ path: "package/sources.json", data: "{}" }])), /not part of the Documentation package/],
    ["a source map", makeTarball(goodEntries([{ path: "package/dist/index.js.map", data: "{}" }])), /not part of the Documentation package/],
    ["a lifecycle script", makeTarball(goodEntries([], goodPackageJson(undefined, undefined, { scripts: { postinstall: "x" } }))), /has scripts \(including lifecycle scripts\)/],
    ["a bin", makeTarball(goodEntries([], goodPackageJson(undefined, undefined, { bin: { x: "x.js" } }))), /has bin/],
    ["bundled dependencies", makeTarball(goodEntries([], goodPackageJson(undefined, undefined, { bundleDependencies: ["unified"] }))), /bundleDependencies/],
    ["a range dependency", makeTarball(goodEntries([], goodPackageJson(undefined, undefined, { dependencies: { unified: "^11.0.5" } }))), /not an exact version/],
    ["a public package", makeTarball(goodEntries([], goodPackageJson(undefined, undefined, { private: false }))), /not private/],
    ["another name or version", makeTarball(goodEntries([], goodPackageJson("@rdd-toolkit/other"))), /names @rdd-toolkit\/other/],
    ["an absolute local path", makeTarball(goodEntries([{ path: "package/content/p.md", data: `See ${["", "Users", "someone", "project"].join("/")}.` }])), /an absolute local path/],
    ["an e-mail address", makeTarball(goodEntries([{ path: "package/content/e.md", data: "Write to someone@example.com." }])), /an e-mail address/],
    ["a credential", makeTarball(goodEntries([{ path: "package/content/k.md", data: "token ghp_abcdefghijklmnopqrstuvwxyz123456" }])), /a credential/],
    ["a Landing-internal record", makeTarball(goodEntries([{ path: "package/content/l.md", data: "see rdd_toolkit_landing/knowledge" }])), /a Landing-internal record/],
  ])("refuses %s", (_, tarball, message) => {
    expect(problemsOf(tarball).join("\n")).toMatch(message);
  });

  it("refuses a package without its identity file", () => {
    expect(problemsOf(makeTarball(goodEntries().filter((entry) => !entry.path.endsWith("rdd-artifact.json")))).join("\n")).toMatch(/no package\/rdd-artifact\.json/);
  });
});

const sources = (workspace: string): string[] =>
  readdirSync(path.join(repositoryRoot, workspace), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(ts|js|mjs|json)$/.test(entry.name) && !entry.parentPath.includes("node_modules") && !entry.parentPath.includes(`${path.sep}dist`))
    .map((entry) => path.join(entry.parentPath, entry.name));

// A path into the Landing repository or the evidence directory, or any user's home. Assembled from parts so that this
// file does not contain what it looks for.
// The Documentation's illustrative home `/Users/you/` (decision D-1) is the one home directory allowed.
const LANDING_PATH = new RegExp(["\\/rdd_toolkit", "_landing", "|landing-", "evidence\\/", "|\\/Users", "\\/(?!you\\/)[a-z]"].join(""));

describe("no network, Git read-only, no Landing paths (GT-R2)", () => {
  it("no source of the release tool imports a network module or fetches", () => {
    for (const file of sources("tools/presentation/src")) {
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/from\s+["'](node:)?(http|https|http2|net|dns|tls|dgram)["']|from\s+["']undici["']|\bfetch\(|\bWebSocket\b/);
    }
  });

  it.each([["commit", "-m", "x"], ["tag", "presentation-1"], ["tag", "-a", "x", "--list"], ["push"], ["config", "user.name"], ["fetch"], ["pull"], ["checkout", "main"], ["branch", "x"], ["stash"], ["reset", "--hard"], ["ls-remote", "origin"], ["-c", "x=y", "status"], ["diff", "--output=x"]].map((args) => [args.join(" "), args] as const))(
    "the Git helper refuses git %s",
    (_, args) => {
      expect(refusalOf(args)).not.toBeNull();
      expect(() => git(repositoryRoot, args)).toThrow(/refused/);
    },
  );

  it.each([["status", "--porcelain"], ["rev-parse", "HEAD"], ["show", "HEAD:package.json"], ["tag", "--list"], ["ls-tree", "HEAD"], ["for-each-ref"]].map((args) => [args.join(" "), args] as const))("allows the reading git %s", (_, args) => {
    expect(refusalOf(args)).toBeNull();
  });

  it("the path pattern sees the forms it guards against", () => {
    expect(LANDING_PATH.test(["", "Users", "someone", "x"].join("/"))).toBe(true);
    expect(LANDING_PATH.test(["x", "rdd_toolkit_landing"].join("/"))).toBe(true);
    expect(LANDING_PATH.test(["rdd_toolkit_landing-evidence", "v1"].join("/"))).toBe(true);
    expect(LANDING_PATH.test(["", "Users", "you", "projects"].join("/"))).toBe(false);
  });

  it("names no Landing repository or evidence directory in either new workspace's sources or tests", () => {
    for (const workspace of ["tools/presentation/src", "tools/presentation/test", "public-documentation/src", "public-documentation/test"]) {
      for (const file of sources(workspace)) expect(readFileSync(file, "utf8"), file).not.toMatch(LANDING_PATH);
    }
  });
});

describe("the committed releases root (GT-R3)", () => {
  it("passes check", () => {
    expect(checkReleases(layoutOf(repositoryRoot).releases, { repository: repositoryRoot })).toEqual([]);
  });
});
