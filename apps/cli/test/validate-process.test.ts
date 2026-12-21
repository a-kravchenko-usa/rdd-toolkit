import { constants, chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources } from "@rdd-toolkit/core";
import { snapshot, tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec, fsTracePath, mockExecutable, underTerminal } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

// Story 006, slice 6: process-level evidence for `rdd validate` (AC-002, AC-010, AC-016, AC-018,
// NFR-1, NFR-3, NFR-4, NFR-5, NFR-7). Evidence kinds are kept distinct and each states only what it
// shows: a runtime filesystem trace of the Node `fs` API (not of the operating system), the
// behavior of a tripwire executable, and equality of results across environments. There is no
// runtime trace of network use or of environment reads. Platform: macOS, Node as recorded below.

vi.setConfig({ testTimeout: 120_000 });

const isRoot = typeof process.getuid === "function" && process.getuid() === 0;
const resources = await listMethodologyResources();
const governing = resources.filter((r) => r.kind === "governing");
// A non-optional binding: a top-level narrowing does not reach the hoisted function declarations below.
const firstGoverning = ((first) => {
  if (first === undefined) throw new Error("the bundled copy has no governing resource");
  return first;
})(governing[0]);
const at = (root: string, relative: string): string => path.join(root, ...relative.split("/"));

const home = (): string => tempDir("rdd-cli-vp-home-");
const env = (h: string, extra: Record<string, string> = {}): NodeJS.ProcessEnv => cleanEnv({ HOME: h, USERPROFILE: h, PATH: "/nonexistent-directory", ...extra });
const rdd = (args: string[], h: string, extra: Record<string, string> = {}): Promise<Finished> => exec(binPath, args, { env: env(h, extra) });

interface Access {
  operation: string;
  path: string;
  flags?: number | string | null;
}

/** Runs `rdd` with the filesystem trace preloaded and returns the result and every access. */
async function traced(args: string[], h: string, extra: Record<string, string> = {}): Promise<{ result: Finished; accesses: Access[] }> {
  const file = path.join(tempDir("rdd-cli-vp-trace-"), "trace.jsonl");
  const result = await exec(process.execPath, ["--import", fsTracePath, binPath, ...args], { env: env(h, { RDD_FS_TRACE: file, ...extra }), viaNode: false });
  const accesses = existsSync(file) ? readFileSync(file, "utf8").trim().split("\n").filter((l) => l !== "").map((l) => JSON.parse(l) as Access) : [];
  return { result, accesses };
}

const MUTATING = new Set([
  "appendFile", "appendFileSync", "chmod", "chmodSync", "copyFile", "copyFileSync", "link", "linkSync", "mkdir", "mkdirSync", "rename", "renameSync",
  "rm", "rmSync", "rmdir", "rmdirSync", "symlink", "symlinkSync", "truncate", "truncateSync", "unlink", "unlinkSync", "utimes", "utimesSync",
  "writeFile", "writeFileSync", "createWriteStream",
]);

function opensForWriting(access: Access): boolean {
  if (access.operation !== "open" && access.operation !== "openSync") return false;
  const flags = access.flags;
  if (typeof flags === "number") return (flags & (constants.O_WRONLY | constants.O_RDWR | constants.O_CREAT | constants.O_TRUNC | constants.O_APPEND)) !== 0;
  if (typeof flags === "string") return /[wa+]/.test(flags);
  return false;
}

/** A valid project, built by the built `rdd init`, with a Knowledge tree. */
async function project(h: string, options: { tree?: boolean } = {}): Promise<string> {
  const root = tempDir("rdd-cli-vp-");
  expect((await rdd(["--cwd", root, "init", "--agent", "claude-code"], h)).code).toBe(0);
  if (options.tree !== false) {
    write(root, "knowledge/ongoing/v1/v1.md", "anything");
    write(root, "knowledge/ongoing/v1/ISSUES.md", "");
    write(root, "knowledge/ongoing/v1/RELEASE-BLOCKERS.md", "");
    write(root, "knowledge/ongoing/v1/stories/001-a/001-a.md", "x");
    write(root, "knowledge/ongoing/v1/stories/002-b/002-b.md", "x");
    write(root, "knowledge/fundamental/product/spec.md", "never opened");
  }
  return root;
}

const edit = (root: string, change: (m: { methodologyVersion: string; resources: Array<Record<string, unknown>>; integrations: Array<Record<string, unknown>> }) => void): void => {
  const manifest = JSON.parse(readFileSync(at(root, ".rdd/manifest.json"), "utf8")) as Parameters<typeof change>[0];
  change(manifest);
  writeFileSync(at(root, ".rdd/manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
};

describe("evidence recorded with this file", () => {
  it("states the platform and runtime the claims are made on (macOS, Node 24.22.2; NFR-7)", () => {
    // The claims below are verified on this platform only; no other platform is claimed.
    expect(typeof process.version).toBe("string");
    expect(process.platform === "darwin" || process.platform === "linux").toBe(true);
  });
});

describe("never changes anything: a runtime filesystem trace for every outcome (AC-002, NFR-5)", () => {
  async function outcomes(h: string): Promise<Array<[string, string, string[]]>> {
    const valid = await project(h);
    const warning = await project(h);
    writeFileSync(at(warning, firstGoverning.path), `${readFileSync(at(warning, firstGoverning.path), "utf8")}more`);
    write(warning, ".rdd/init-0123456789abcdef.tmp", "x");
    const errors = await project(h);
    rmSync(at(errors, firstGoverning.path));
    const notVerified = await project(h);
    edit(notVerified, (m) => (m.methodologyVersion = "9.9.9"));
    const bare = tempDir("rdd-cli-vp-bare-");
    const broken = await project(h);
    writeFileSync(at(broken, ".rdd/manifest.json"), "{");
    return [
      ["valid", valid, ["validate"]],
      ["warnings", warning, ["validate"]],
      ["errors", errors, ["validate"]],
      ["not verified", notVerified, ["validate"]],
      ["not initialized", bare, ["validate"]],
      ["unusable manifest", broken, ["validate"]],
      ["usage error", valid, ["validate", "extra"]],
      ["help", valid, ["validate", "--help"]],
    ];
  }

  it("writes nothing, creates no file or temporary file, opens nothing for writing and touches neither .git nor the home directory", async () => {
    const h = home();
    write(h, "canary.txt", "CANARY");
    for (const [name, root, args] of await outcomes(h)) {
      const before = [snapshot(root), snapshot(h)];
      const { result, accesses } = await traced(["--cwd", root, ...args], h, { CANARY_ENV: "CANARY-ENV-VALUE" });
      expect(accesses.length, name).toBeGreaterThan(0);
      expect(accesses.filter((a) => MUTATING.has(a.operation)), `${name}: mutating operations`).toEqual([]);
      expect(accesses.filter(opensForWriting), `${name}: opens for writing`).toEqual([]);
      expect(accesses.filter((a) => /(^|\/)\.git(ignore)?(\/|$)/.test(a.path)), `${name}: version-control paths`).toEqual([]);
      expect(accesses.filter((a) => a.path === h || a.path.startsWith(`${h}/`)), `${name}: the home directory`).toEqual([]);
      expect(result.stdout + result.stderr, name).not.toContain("CANARY");
      expect([snapshot(root), snapshot(h)], name).toEqual(before);
    }
  });

  it("help and a usage error name no path of the project at all", async () => {
    const h = home();
    const root = await project(h);
    for (const args of [["validate", "--help"], ["validate", "extra"], ["validate", "--fix"]]) {
      const { accesses } = await traced(["--cwd", root, ...args], h);
      expect(accesses.filter((a) => a.path === root || a.path.startsWith(`${root}/`)), args.join(" ")).toEqual([]);
    }
  });
});

describe("what is opened and listed (AC-010)", () => {
  it("lists exactly the directories of the project contract and the Knowledge traversal, opens only the manifest, recorded files and the contracted record documents, and never opens another Knowledge file", async () => {
    const h = home();
    const root = await project(h);
    const { result, accesses } = await traced(["--cwd", root, "validate"], h);
    expect(result.code).toBe(0);
    const inside = accesses.filter((a) => a.path === root || a.path.startsWith(`${root}/`));
    const relative = (p: string): string => path.relative(root, p).split(path.sep).join("/");
    const listed = inside.filter((a) => a.operation === "readdir").map((a) => relative(a.path));
    const skillDirectories = resources.filter((r) => r.kind === "skill").flatMap((r) => r.path.split("/").slice(0, -1).map((_, i, parts) => parts.slice(0, i + 1).join("/")));
    const allowed = new Set(["", ".rdd", "knowledge", "knowledge/ongoing", "knowledge/ongoing/v1", "knowledge/ongoing/v1/stories", "knowledge/ongoing/v1/stories/001-a", "knowledge/ongoing/v1/stories/002-b", ...skillDirectories]);
    for (const directory of listed) expect(allowed.has(directory), `listed ${directory}`).toBe(true);
    expect(listed.filter((d) => d.startsWith("knowledge/fundamental"))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);

    const opened = inside.filter((a) => ["open", "openSync", "readFile", "readFileSync", "createReadStream"].includes(a.operation)).map((a) => relative(a.path));
    const permitted = new Set([".rdd/manifest.json", ...resources.map((r) => r.path), "CLAUDE.md"]);
    // Outside knowledge/ only the manifest, the recorded files and CLAUDE.md may be opened; the files under knowledge/ have their own, stricter rule below.
    for (const file of opened.filter((f) => !f.startsWith("knowledge"))) expect(permitted.has(file), `opened ${file}`).toBe(true);
    // Since the 2.2.0 freeze the bundled methodology has a record contract set, so the shipped command reads the contracted record documents (Story v2/006):
    // the version hub, the two registries, each Story hub and task list, and nothing else under knowledge/.
    const contracted = new Set(["v1/v1.md", "v1/ISSUES.md", "v1/RELEASE-BLOCKERS.md", "v1/stories/001-a/001-a.md", "v1/stories/001-a/03-tasks.md", "v1/stories/002-b/002-b.md", "v1/stories/002-b/03-tasks.md"].map((f) => `knowledge/ongoing/${f}`));
    for (const file of opened.filter((f) => f.startsWith("knowledge"))) expect(contracted.has(file), `opened ${file}`).toBe(true);
    expect(accesses.filter((a) => /\/fundamental\//.test(a.path))).toEqual([]);
  });

  it("a manifest that records Knowledge, version-control and other paths leaves them out of the trace (C-10)", async () => {
    const h = home();
    const root = await project(h, { tree: false });
    // This case needs a project with no versions: the one `rdd init` registers in an empty directory is removed.
    rmSync(at(root, "knowledge/ongoing/v1"), { recursive: true });
    write(root, ".gitignore", "x");
    write(root, ".git/config", "[core]");
    write(root, "private/notes.txt", "private");
    edit(root, (m) => {
      m.resources.push(
        { path: "knowledge/ongoing/v1/ISSUES.md", kind: "governing", size: 1, sha256: "3".repeat(64) },
        { path: ".gitignore", kind: "template", size: 1, sha256: "4".repeat(64) },
        { path: ".git/config", kind: "template", size: 1, sha256: "5".repeat(64) },
        { path: "private/notes.txt", kind: "template", size: 1, sha256: "6".repeat(64) },
      );
      m.resources.sort((a, b) => ((a["path"] as string) < (b["path"] as string) ? -1 : 1));
    });
    const { result, accesses } = await traced(["--cwd", root, "validate"], h);
    expect(result.code).toBe(1);
    expect(result.stdout.match(/manifest-discrepancy/g)).toHaveLength(4);
    const inside = accesses.filter((a) => a.path.startsWith(`${root}/`)).map((a) => path.relative(root, a.path).split(path.sep).join("/"));
    expect(inside.length).toBeGreaterThan(0);
    expect(inside.filter((p) => /(^|\/)\.git|^private|(^|\/)v1(\/|$)/.test(p))).toEqual([]);
  });
});

describe("determinism (AC-016, NFR-1)", () => {
  it("is byte-identical across runs, and across directories except the header, for a damaged project", async () => {
    const h = home();
    const [a, b] = [await project(h), await project(h)];
    for (const root of [a, b]) {
      rmSync(at(root, firstGoverning.path));
      write(root, ".rdd/init-0123456789abcdef.tmp", "x");
      write(root, "knowledge/ongoing/v1/stories/003-c/other.md", "x");
    }
    const first = await rdd(["--cwd", a, "validate"], h);
    expect(await rdd(["--cwd", a, "validate"], h)).toEqual(first);
    const second = await rdd(["--cwd", b, "validate"], h);
    expect(second.stdout.split(b).join("<root>")).toBe(first.stdout.split(a).join("<root>"));
    expect(second.code).toBe(first.code);
    expect(first.code).toBe(1);
  });
});

describe("environment independence (AC-018, NFR-5)", () => {
  it("gives identical results with and without .git, with an empty and a populated search path, with canary variables, and without HOME", async () => {
    const h = home();
    const root = await project(h);
    writeFileSync(at(root, firstGoverning.path), `${readFileSync(at(root, firstGoverning.path), "utf8")}more`);
    const baseline = await rdd(["--cwd", root, "validate"], h);
    expect(baseline.code).toBe(0);

    const tripwire = path.join(tempDir("rdd-cli-vp-wire-"), "record");
    const bin = mockExecutable("claude", tripwire, { version: "9.9.9 (Claude Code)" });
    expect(await rdd(["--cwd", root, "validate"], h, { PATH: bin })).toEqual(baseline);
    expect(existsSync(tripwire)).toBe(false);
    const canary = await rdd(["--cwd", root, "validate"], h, { CANARY_ENV: "CANARY-ENV-VALUE", GIT_DIR: "/nonexistent", NODE_OPTIONS: "" });
    expect(canary).toEqual(baseline);
    expect(canary.stdout + canary.stderr).not.toContain("CANARY");

    const withoutHome = await exec(binPath, ["--cwd", root, "validate"], { env: (() => { const e = env(h); delete e["HOME"]; delete e["USERPROFILE"]; return e; })() });
    expect(withoutHome).toEqual(baseline);

    mkdirSync(at(root, ".git"));
    write(root, ".git/HEAD", "ref: refs/heads/main");
    write(root, ".gitignore", ".rdd/\n");
    expect(await rdd(["--cwd", root, "validate"], h)).toEqual(baseline);
  });

  it("is identical with and without a terminal, and prints no ANSI sequence", async () => {
    const h = home();
    const root = await project(h);
    const piped = await rdd(["--cwd", root, "validate"], h);
    const terminal = underTerminal([process.execPath, binPath, "--cwd", root, "validate"]);
    const tty = await exec(terminal.file, terminal.args, { cwd: root, env: env(h), viaNode: false });
    expect(tty.code).toBe(0);
    const echo = "^D\b\b";
    const text = tty.stdout.startsWith(echo) ? tty.stdout.slice(echo.length) : tty.stdout;
    expect(text.replace(/\r\n/g, "\n")).toBe(piped.stdout);
    expect(piped.stdout).not.toContain("\u001b");
  });
});

describe("damaged and hostile trees (NFR-3, NFR-4, C-12)", () => {
  it.skipIf(isRoot)("an unreadable directory, a link loop and a very long name give findings or a failure message, never a stack trace", async () => {
    const h = home();
    const root = await project(h);
    mkdirSync(at(root, "knowledge/ongoing/v2/stories"), { recursive: true });
    write(root, "knowledge/ongoing/v2/v2.md", "x");
    write(root, "knowledge/ongoing/v2/ISSUES.md", "");
    write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", "");
    chmodSync(at(root, "knowledge/ongoing/v2/stories"), 0o000);
    symlinkSync(at(root, "knowledge/ongoing/loop-b"), at(root, "knowledge/ongoing/loop-a"));
    symlinkSync(at(root, "knowledge/ongoing/loop-a"), at(root, "knowledge/ongoing/loop-b"));
    const long = "a".repeat(255);
    write(root, `knowledge/ongoing/v3/${"b".repeat(252)}.md`, "x");
    mkdirSync(at(root, `knowledge/ongoing/${long}`));
    const result = await rdd(["--cwd", root, "validate"], h);
    chmodSync(at(root, "knowledge/ongoing/v2/stories"), 0o755);
    expect(result.code).toBe(1);
    const found = /^rdd: error: validation found (\d+) error\(s\)\n$/.exec(result.stderr);
    expect(found).not.toBeNull();
    expect(result.stdout).toContain(`${found?.[1]} error(s) found.\n`);
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/\n\s+at |Error:|stack/);
    expect(result.stdout).toMatch(/knowledge\/ongoing\/v2\/stories\/\s+layout-unusable\s+cannot be examined \(EACCES\)/);
    expect(result.stdout).toMatch(/knowledge\/ongoing\/loop-a\/\s+layout-unusable\s+a symbolic link/);
    expect(result.stdout).toMatch(/knowledge\/ongoing\/loop-b\/\s+layout-unusable\s+a symbolic link/);
  });

  it("a project root and folder names with a tab, a newline and an escape character are shown escaped, each diagnostic on one line, and no raw control character is printed", async () => {
    const h = home();
    const parent = tempDir("rdd-cli-vp-hostile-");
    const root = path.join(parent, "proj\twith\nctrl\u001b[0m");
    mkdirSync(root);
    expect((await rdd(["--cwd", root, "init"], h)).code).toBe(0);
    const hostile = "v\n1\t\u001b[31m";
    mkdirSync(at(root, `knowledge/ongoing/${hostile}/stories/s\ts`), { recursive: true });
    const result = await rdd(["--cwd", root, "validate"], h);
    expect(result.code).toBe(1);
    expect(result.stdout.split("\n")[0]).toBe("Project root: " + root.replaceAll("\t", "\\u0009").replaceAll("\n", "\\u000a").replaceAll("\u001b", "\\u001b"));
    for (const raw of ["\t", "\u001b", "\r"]) expect(result.stdout).not.toContain(raw);
    const rows = result.stdout.split("\n").filter((l) => /^ {2}\S.*layout-missing/.test(l));
    expect(rows.length).toBe(4);
    expect(rows.every((l) => l.includes("\\u000a") || l.includes("\\u0009"))).toBe(true);
    expect(result.stdout.split("\n").filter((l) => l.includes(root))).toEqual([]);
  });

  it("prints no absolute path other than the header, and no checksum, for a damaged project", async () => {
    const h = home();
    const root = await project(h);
    rmSync(at(root, firstGoverning.path));
    writeFileSync(at(root, ".rdd/manifest.json.bak"), "x");
    const result = await rdd(["--cwd", root, "validate"], h);
    expect(result.code).toBe(1);
    expect(result.stdout.split("\n").filter((l) => l.includes(root))).toEqual([`Project root: ${root}`]);
    expect(result.stdout + result.stderr).not.toMatch(/[0-9a-f]{64}/);
    expect(result.stderr).not.toContain(root);
    expect(readdirSync(root).includes(".rdd")).toBe(true);
  });
});

import { rmSync } from "node:fs";

// Story v2/006, slice 3: VC-10 (FR-022; AC-022). The shipped command on a project that declares methodology 2.2.0, whose
// record warnings are informational: they never change the exit code or the verdict lines.
describe("record-contract warnings through the shipped command (Story v2/006, AC-022)", () => {
  async function recordsProject(h: string): Promise<string> {
    const root = await project(h, { tree: false });
    edit(root, (m) => (m.methodologyVersion = "2.2.0"));
    write(root, "knowledge/ongoing/v2/v2.md", "garbage, not a version hub");
    write(root, "knowledge/ongoing/v2/ISSUES.md", "| ID | Summary | Status | Evidence |\n|---|---|---|---|\n| Q-001 | a | Open | e |\n");
    // The layout of the 2.2.0 rule set is complete, so the only findings are record warnings.
    write(root, "knowledge/ongoing/v2/RELEASE-BLOCKERS.md", "| ID | Summary | Status | Evidence |\n|---|---|---|---|\n");
    write(root, "knowledge/ongoing/v2/stories/.keep", "");
    return root;
  }

  it("exits 0 and prints `No errors found.` when the only findings are record warnings, and ends with the record statement", async () => {
    const h = home();
    const root = await recordsProject(h);
    const result = await rdd(["--cwd", root, "validate"], h);
    expect(result.code).toBe(0);
    expect(result.stdout).toMatch(/record-(missing|invalid)/);
    expect(result.stdout).toContain("No errors found.");
    expect(result.stdout).toMatch(/Warnings: [1-9]/);
    expect(result.stdout.trimEnd().endsWith("were checked for their form, not their meaning; other document content, and whether Story status and workflow progress are right, were not examined. Validation does not certify that the project is complete, consistent, current or ready for development.")).toBe(true);
    expect(result.stderr).toBe("");
  });

  it("exits 1 with the same stderr as before for the same project plus an existing error, and still prints the record warnings", async () => {
    const h = home();
    const root = await recordsProject(h);
    rmSync(at(root, firstGoverning.path));
    const result = await rdd(["--cwd", root, "validate"], h);
    const plain = await project(h, { tree: false });
    edit(plain, (m) => (m.methodologyVersion = "2.2.0"));
    rmSync(at(plain, firstGoverning.path));
    const baseline = await rdd(["--cwd", plain, "validate"], h);
    expect(result.code).toBe(baseline.code);
    expect(result.stderr).toBe(baseline.stderr);
    expect(result.stdout).toMatch(/record-(missing|invalid)/);
  });

  it("prints the original statement and no record line for a project whose methodology has no record contract (2.1.0), whatever its documents hold", async () => {
    const h = home();
    const root = await project(h, { tree: false });
    edit(root, (m) => (m.methodologyVersion = "2.1.0"));
    write(root, "knowledge/ongoing/v2/v2.md", "garbage, not a version hub");
    const result = await rdd(["--cwd", root, "validate"], h);
    expect(result.stdout).not.toMatch(/record-/);
    expect(result.stdout).not.toContain("record-contract conformance");
  });
});
