import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { listMethodologyResources, readMethodologyResource } from "@rdd-toolkit/core";
import { maskCreatedDay, snapshot, tempDir, write } from "./init-helpers.js";
import { binPath, cleanEnv, exec, finish, fsTracePath, startPausedInit, underTerminal } from "./process-helpers.js";
import type { Finished } from "./process-helpers.js";

vi.setConfig({ testTimeout: 60_000 });

const home = (): string => tempDir("rdd-cli-init-home-");
const env = (h: string): NodeJS.ProcessEnv => cleanEnv({ HOME: h, USERPROFILE: h, XDG_CONFIG_HOME: path.join(h, ".config") });

async function rdd(args: string[], options: { cwd: string; home: string }): Promise<Finished> {
  return exec(binPath, args, { cwd: options.cwd, env: env(options.home) });
}

/** Replaces the project root by a placeholder, so outputs of different directories can be compared. */
const normalize = (text: string, root: string): string => text.split(root).join("<root>");

async function installedResources(): Promise<Array<{ path: string; bytes: Uint8Array }>> {
  const listed = (await listMethodologyResources()).filter((r) => r.kind === "governing" || r.kind === "template");
  return Promise.all(listed.map(async (r) => ({ path: r.path, bytes: await readMethodologyResource(r.path) })));
}

describe("the target directory (AC-002)", () => {
  it("initializes the directory it is run in", async () => {
    const [root, h] = [tempDir(), home()];
    const result = await rdd(["init"], { cwd: root, home: h });
    expect(result.code).toBe(0);
    expect(result.stdout.split("\n")[0]).toBe(`Project root: ${root}`);
    expect(existsSync(path.join(root, ".rdd", "manifest.json"))).toBe(true);
  });

  it("initializes the --cwd target and leaves the calling directory alone", async () => {
    const [target, caller, h] = [tempDir(), tempDir("rdd-cli-init-caller-"), home()];
    const before = snapshot(caller);
    const result = await rdd(["--cwd", target, "init"], { cwd: caller, home: h });
    expect(result.code).toBe(0);
    expect(existsSync(path.join(target, ".rdd", "manifest.json"))).toBe(true);
    expect(snapshot(caller)).toEqual(before);
  });

  it("writes into the real directory when reached through a link, and shows the canonical root", async () => {
    const [base, h] = [tempDir(), home()];
    const real = path.join(base, "real");
    mkdirSync(real);
    symlinkSync(real, path.join(base, "link"));
    const result = await rdd(["--cwd", "link", "init"], { cwd: base, home: h });
    expect(result.code).toBe(0);
    expect(result.stdout.split("\n")[0]).toBe(`Project root: ${real}`);
    expect(existsSync(path.join(real, ".rdd", "manifest.json"))).toBe(true);
    expect(existsSync(path.join(base, ".rdd"))).toBe(false);
  });

  it("fails with the Story 001 messages for a missing path or a file, creating nothing", async () => {
    const [base, h] = [tempDir(), home()];
    write(base, "file.txt", "x");
    const before = snapshot(base);
    const missing = await rdd(["--cwd", "missing", "init"], { cwd: base, home: h });
    expect(missing).toMatchObject({ code: 1, stdout: "" });
    expect(missing.stderr).toBe(`rdd: error: working directory does not exist: ${JSON.stringify(path.join(base, "missing"))}\n`);
    const file = await rdd(["--cwd", "file.txt", "init"], { cwd: base, home: h });
    expect(file).toMatchObject({ code: 1, stdout: "" });
    expect(file.stderr).toBe(`rdd: error: working directory is not a directory: ${JSON.stringify(path.join(base, "file.txt"))}\n`);
    expect(snapshot(base)).toEqual(before);
  });
});

describe("a project root with spaces and non-ASCII characters (AC-017)", () => {
  it("initializes and reports it as is", async () => {
    const [base, h] = [tempDir(), home()];
    const root = path.join(base, "my project é 日本");
    mkdirSync(root);
    const result = await rdd(["init"], { cwd: root, home: h });
    expect(result.code).toBe(0);
    expect(result.stdout.split("\n")[0]).toBe(`Project root: ${root}`);
    expect(existsSync(path.join(root, ".rdd", "manifest.json"))).toBe(true);
  });
});

describe("no version control coupling and no global state (AC-013)", () => {
  it("treats a .git directory, a .git file and a .gitignore as ordinary names: same output, none changed, none created", async () => {
    const h = home();
    const plain = tempDir();
    const withGitDirectory = tempDir();
    const withGitFile = tempDir();
    write(withGitDirectory, ".git/HEAD", "ref: refs/heads/main");
    write(withGitDirectory, ".gitignore", "node_modules\n");
    write(withGitFile, ".git", "gitdir: ../elsewhere");
    write(withGitFile, ".gitignore", "dist\n");
    const gitBefore = snapshot(withGitDirectory).filter((l) => /^\.git/.test(l));
    const fileBefore = snapshot(withGitFile).filter((l) => /^\.git/.test(l));

    const outputs: string[] = [];
    for (const root of [plain, withGitDirectory, withGitFile]) {
      const result = await rdd(["init"], { cwd: root, home: h });
      expect(result.code).toBe(0);
      outputs.push(normalize(result.stdout, root));
    }
    expect(outputs[1]).toBe(outputs[0]);
    expect(outputs[2]).toBe(outputs[0]);
    expect(snapshot(withGitDirectory).filter((l) => /^\.git/.test(l))).toEqual(gitBefore);
    expect(snapshot(withGitFile).filter((l) => /^\.git/.test(l))).toEqual(fileBefore);
    expect(existsSync(path.join(plain, ".git"))).toBe(false);
    expect(existsSync(path.join(plain, ".gitignore"))).toBe(false);
  });

  it("is not influenced by a configuration file in the home directory, and writes nothing there", async () => {
    const [h1, h2] = [home(), home()];
    write(h2, ".config/rdd/config.json", '{"anything": true}');
    write(h2, ".rddrc", "x");
    const homeBefore = snapshot(h2);
    const [a, b] = [tempDir(), tempDir()];
    const first = await rdd(["init"], { cwd: a, home: h1 });
    const second = await rdd(["init"], { cwd: b, home: h2 });
    expect(normalize(second.stdout, b)).toBe(normalize(first.stdout, a));
    expect(snapshot(h2)).toEqual(homeBefore);
    expect(snapshot(h1)).toEqual([]);
  });
});

describe("containment in every outcome (AC-012)", () => {
  it("leaves a sentinel beside the root, the home directory and the calling directory unchanged", async () => {
    const [outer, h, caller] = [tempDir(), home(), tempDir("rdd-cli-init-caller-")];
    const sentinel = path.join(outer, "sentinel");
    write(outer, "sentinel/keep.txt", "keep");
    const outcomes: Array<[string, (root: string) => void]> = [
      ["preview", () => undefined],
      ["real run", () => undefined],
      ["refusal", (root) => write(root, "AGENTS.md", "user")],
      ["invalid manifest", (root) => write(root, ".rdd/manifest.json", "{ nope")],
    ];
    const args = (name: string): string[] => (name === "preview" ? ["init", "--dry-run"] : ["init"]);
    let index = 0;
    for (const [name, arrange] of outcomes) {
      const root = path.join(outer, `project-${index++}`);
      mkdirSync(root);
      arrange(root);
      const before = [snapshot(sentinel), snapshot(h), snapshot(caller)];
      await rdd(["--cwd", root, ...args(name)], { cwd: caller, home: h });
      expect([snapshot(sentinel), snapshot(h), snapshot(caller)], name).toEqual(before);
    }
    expect(snapshot(outer).filter((l) => l.includes(".rdd") && !/^project-\d/.test(l))).toEqual([]);
  });
});

describe("output (AC-014)", () => {
  // eslint-disable-next-line no-control-regex
  const ANSI = /\u001b/;
  const STACK = /\n\s+at\s/;

  async function outcomes(h: string): Promise<Array<{ name: string; root: string; result: Finished }>> {
    const make = (arrange: (root: string) => void): string => {
      const root = tempDir();
      arrange(root);
      return root;
    };
    const cases: Array<[string, string[], (root: string) => void]> = [
      ["preview", ["init", "--dry-run"], () => undefined],
      ["initialized", ["init"], () => undefined],
      ["already initialized", ["init"], (root) => write(root, ".rdd/manifest.json", `${JSON.stringify({ formatVersion: 1, methodologyVersion: "1.0.0", toolkitVersion: "0.0.0", integrations: [], resources: [] })}\n`)],
      ["refusal", ["init"], (root) => write(root, "AGENTS.md", "user")],
      ["preview with conflicts", ["init", "--dry-run"], (root) => mkdirSync(path.join(root, "Knowledge"))],
      ["invalid manifest", ["init"], (root) => write(root, ".rdd/manifest.json", "{ nope")],
      ["usage error", ["init", "extra"], () => undefined],
    ];
    const results = [];
    for (const [name, args, arrange] of cases) {
      const root = make(arrange);
      results.push({ name, root, result: await rdd(["--cwd", root, ...args], { cwd: root, home: h }) });
    }
    return results;
  }

  it("has no ANSI sequences or stack traces, and prints no absolute path except the project root, once, in the header", async () => {
    const h = home();
    const names = [os.userInfo().username, os.hostname(), os.homedir()].filter((v) => v.length >= 4);
    for (const { name, root, result } of await outcomes(h)) {
      const text = `${result.stdout}${result.stderr}`;
      expect(text, name).not.toMatch(ANSI);
      expect(text, name).not.toMatch(STACK);
      const occurrences = text.split(root).length - 1;
      expect(occurrences, name).toBeLessThanOrEqual(1);
      if (occurrences === 1) expect(result.stdout.startsWith(`Project root: ${root}\n`), name).toBe(true);
      const rest = text.split(root).join("");
      expect(rest, name).not.toMatch(/(^|[\s"'(])\/[A-Za-z0-9._-]/);
      expect(rest, name).not.toMatch(/(^|[\s"'(])~/);
      for (const secret of names) expect(rest, `${name}: ${secret}`).not.toContain(secret);
    }
  });

  it("uses the exit codes of the contract and the right channel for every outcome", async () => {
    const byName = Object.fromEntries((await outcomes(home())).map((o) => [o.name, o.result]));
    expect(byName["preview"]).toMatchObject({ code: 0, stderr: "" });
    expect(byName["initialized"]).toMatchObject({ code: 0, stderr: "" });
    expect(byName["already initialized"]).toMatchObject({ code: 0, stderr: "" });
    expect(byName["refusal"]).toMatchObject({ code: 1, stdout: "" });
    expect(byName["preview with conflicts"]?.code).toBe(1);
    expect(byName["preview with conflicts"]?.stdout).toContain("conflict");
    expect(byName["invalid manifest"]).toMatchObject({ code: 1, stdout: "" });
    expect(byName["usage error"]).toMatchObject({ code: 2, stdout: "" });
  });

  it("is byte-identical across two runs on identical state", async () => {
    const h = home();
    const [a, b] = [tempDir(), tempDir()];
    for (const root of [a, b]) write(root, "AGENTS.md", "user");
    const first = await rdd(["init"], { cwd: a, home: h });
    const second = await rdd(["init"], { cwd: b, home: h });
    expect(normalize(second.stderr, b)).toBe(normalize(first.stderr, a));
    const again = await rdd(["init", "--dry-run"], { cwd: a, home: h });
    const same = await rdd(["init", "--dry-run"], { cwd: a, home: h });
    expect(same).toEqual(again);
  });

  it("is identical with and without a terminal", async () => {
    const h = home();
    const root = tempDir();
    const piped = await rdd(["init", "--dry-run"], { cwd: root, home: h });
    const terminal = underTerminal([process.execPath, binPath, "--cwd", root, "init", "--dry-run"]);
    const tty = await exec(terminal.file, terminal.args, { cwd: root, env: env(h), viaNode: false });
    expect(tty.code).toBe(0);
    // `script` echoes the end of its own standard input as "^D" plus two backspaces before the command output.
    const echo = "^D\b\b";
    const text = tty.stdout.startsWith(echo) ? tty.stdout.slice(echo.length) : tty.stdout;
    expect(text.replace(/\r\n/g, "\n")).toBe(piped.stdout);
  });

  it("never reads standard input: it completes with stdin ignored and with an open pipe nothing is written to", async () => {
    const h = home();
    const closed = tempDir();
    expect((await rdd(["init"], { cwd: closed, home: h })).code).toBe(0);

    const open = tempDir();
    const child = spawn(process.execPath, [binPath, "init"], { cwd: open, env: env(h), stdio: ["pipe", "pipe", "pipe"] });
    const result = await finish(child);
    expect(result.code).toBe(0);
    child.stdin?.destroy();
    expect(existsSync(path.join(open, ".rdd", "manifest.json"))).toBe(true);
  });
});

describe("the installed files", () => {
  it("are byte-identical to the verified bundled resources", async () => {
    const [root, h] = [tempDir(), home()];
    await rdd(["init"], { cwd: root, home: h });
    for (const resource of await installedResources()) {
      expect(Buffer.from(readFileSync(path.join(root, ...resource.path.split("/")))).equals(Buffer.from(resource.bytes)), resource.path).toBe(true);
    }
  });
});

describe("interruption at four points, by SIGINT and SIGTERM (AC-011, FR-014.4, FR-015)", () => {
  function tree(root: string): string[] {
    const out: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        out.push(path.relative(root, full));
        if (entry.isDirectory()) walk(full);
      }
    };
    walk(root);
    return out.sort();
  }

  async function reference(h: string): Promise<{ names: string[]; bytes: Map<string, Buffer> }> {
    const root = tempDir();
    await rdd(["init"], { cwd: root, home: h });
    const names = tree(root);
    const files = names.filter((n) => !statSync(path.join(root, n)).isDirectory());
    return { names, bytes: new Map(files.map((n) => [n, readFileSync(path.join(root, n))])) };
  }

  async function interrupted(point: string, signal: "SIGINT" | "SIGTERM"): Promise<{ root: string; home: string; result: Finished }> {
    const [root, h, scratch] = [tempDir(), home(), tempDir("rdd-cli-init-handshake-")];
    const paused = startPausedInit(root, point, path.join(scratch, "reached"), h);
    await paused.reached;
    paused.child.kill(signal);
    return { root, home: h, result: await finish(paused.child) };
  }

  const beforeCommit: Array<[string, string]> = [
    ["after the first directory", "dir:1"],
    ["a resource's temporary file written but not linked", "temp:2"],
    ["the manifest's temporary file written but not linked", "temp:MANIFEST"],
  ];

  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    for (const [label, rawPoint] of beforeCommit) {
      it(`${signal} ${label}: the interruption outcome, no manifest, nothing partial, and a rerun converges`, async () => {
        const resources = (await listMethodologyResources()).filter((r) => r.kind === "governing" || r.kind === "template");
        // The manifest is the last file: it follows the resources, the placeholder of knowledge/fundamental/ and the four files of the first version.
        const point = rawPoint.replace("MANIFEST", String(resources.length + 6));
        const { root, home: h, result } = await interrupted(point, signal);

        if (signal === "SIGINT") expect(result).toMatchObject({ code: 130, signal: null });
        else expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
        expect(result.stderr).toContain("rdd: error: initialization was interrupted\n");
        expect(result.stderr).toContain('No manifest was written by this run. Run "rdd init" again to complete the initialization.\n');
        expect(result.stdout).not.toContain("Created:");
        expect(result.stdout).not.toContain("Initialized with");

        const names = tree(root);
        expect(names.filter((n) => n.endsWith(".tmp")), "no temporary file").toEqual([]);
        expect(names.includes(path.join(".rdd", "manifest.json")), "no manifest").toBe(false);
        if (rawPoint === "temp:MANIFEST") expect(names, "the pause is after the last file of the first version was published").toContain(path.join("knowledge", "ongoing", "v1", "v1.md"));
        for (const resource of await installedResources()) {
          const file = path.join(root, ...resource.path.split("/"));
          if (existsSync(file)) expect(Buffer.from(readFileSync(file)).equals(Buffer.from(resource.bytes)), `${resource.path} is complete`).toBe(true);
        }
        // What the report lists exists.
        const listed = result.stderr.split("Created before the interruption:\n")[1]?.split("\nNo manifest")[0]?.split("\n").map((l) => l.trim().replace(/\/$/, "")) ?? [];
        for (const entry of listed.filter((l) => l !== "")) expect(names, entry).toContain(entry);

        const rerun = await rdd(["init"], { cwd: root, home: h });
        expect(rerun.code).toBe(0);
        const clean = await reference(h);
        expect(tree(root)).toEqual(clean.names);
        for (const [name, bytes] of clean.bytes) expect(maskCreatedDay(name, readFileSync(path.join(root, name))).equals(maskCreatedDay(name, bytes)), name).toBe(true);
      });
    }

    it(`${signal} after the manifest was linked (the commit point passed): success, exit 0, no interruption message, a valid manifest, and a rerun is already initialized`, async () => {
      const { root, home: h, result } = await interrupted("after-manifest-link", signal);
      expect(result.code).toBe(0);
      expect(result.signal).toBe(null);
      expect(result.stdout).toContain("Initialized with methodology");
      expect(result.stderr).toBe("");
      expect(result.stderr).not.toContain("interrupted");
      expect(tree(root).filter((n) => n.endsWith(".tmp"))).toEqual([]);
      expect(JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8"))).toMatchObject({ formatVersion: 1 });
      expect((await rdd(["init"], { cwd: root, home: h })).stdout).toContain("Already initialized");
    });
  }
});

describe("two processes initializing one directory at the same time (AC-020, model situation 2)", () => {
  it("30 overlapping pairs: nothing partial or overwritten, at most one manifest creation, truthful reports, and a rerun converges", async () => {
    const h = home();
    const resources = await installedResources();
    const cleanRoot = tempDir();
    await rdd(["init"], { cwd: cleanRoot, home: h });
    const cleanManifest = readFileSync(path.join(cleanRoot, ".rdd", "manifest.json"));

    for (let iteration = 0; iteration < 30; iteration++) {
      const root = tempDir();
      const results = await Promise.all([rdd(["init"], { cwd: root, home: h }), rdd(["init"], { cwd: root, home: h })]);
      for (const result of results) {
        expect([0, 1], `iteration ${iteration}`).toContain(result.code);
        if (result.code === 1) {
          // A failure is reported and names a path (or, if a plan was refused, its conflicts).
          expect(result.stderr, `iteration ${iteration}`).toMatch(/rdd: error: (cannot create "[^"]+": |initialization refused)/);
          expect(result.stdout).toBe("");
        } else {
          expect(result.stdout, `iteration ${iteration}`).toMatch(/Initialized with methodology|Already initialized with methodology/);
        }
      }
      // At most one process created the manifest.
      const creators = results.filter((r) => r.code === 0 && /Created:\n[\s\S]*\.rdd\/manifest\.json\n/.test(r.stdout));
      expect(creators.length, `iteration ${iteration}`).toBeLessThanOrEqual(1);
      // Everything present is complete, and no temporary file remains.
      const names: string[] = [];
      const walk = (dir: string): void => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          names.push(path.relative(root, full));
          if (entry.isDirectory()) walk(full);
        }
      };
      walk(root);
      expect(names.filter((n) => n.endsWith(".tmp")), `iteration ${iteration}`).toEqual([]);
      for (const resource of resources) {
        const file = path.join(root, ...resource.path.split("/"));
        if (existsSync(file)) expect(Buffer.from(readFileSync(file)).equals(Buffer.from(resource.bytes)), `${iteration} ${resource.path}`).toBe(true);
      }
      const manifestFile = path.join(root, ".rdd", "manifest.json");
      if (existsSync(manifestFile)) expect(readFileSync(manifestFile).equals(cleanManifest), `iteration ${iteration}`).toBe(true);

      const rerun = await rdd(["init"], { cwd: root, home: h });
      expect(rerun.code, `iteration ${iteration}`).toBe(0);
      for (const resource of resources) {
        expect(Buffer.from(readFileSync(path.join(root, ...resource.path.split("/")))).equals(Buffer.from(resource.bytes)), resource.path).toBe(true);
      }
      expect(readFileSync(manifestFile).equals(cleanManifest), `iteration ${iteration}`).toBe(true);
    }
  }, 180_000);
});


describe("initialization with an integration (Story 004: FR-016, AC-012, NFR-6, AC-018)", () => {
  const AGENT = ["--agent", "claude-code"];

  function tree(root: string): string[] {
    const out: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        out.push(path.relative(root, full));
        if (entry.isDirectory()) walk(full);
      }
    };
    walk(root);
    return out.sort();
  }

  const files = (root: string): string[] => tree(root).filter((n) => !statSync(path.join(root, n)).isDirectory());

  async function reference(h: string): Promise<{ names: string[]; bytes: Map<string, Buffer> }> {
    const root = tempDir();
    expect((await rdd(["init", ...AGENT], { cwd: root, home: h })).code).toBe(0);
    return { names: tree(root), bytes: new Map(files(root).map((n) => [n, readFileSync(path.join(root, n))])) };
  }

  it("initializes a project root with spaces and non-ASCII characters and reports it as is", async () => {
    const [base, h] = [tempDir(), home()];
    const root = path.join(base, "proyecto ñandú ✓");
    mkdirSync(root);
    const result = await rdd(["init", ...AGENT], { cwd: root, home: h });
    expect(result.code).toBe(0);
    expect(result.stdout.split("\n")[0]).toBe(`Project root: ${root}`);
    expect(result.stdout).toContain("  CLAUDE.md (claude-code)\n");
    expect(tree(root)).toEqual((await reference(h)).names);
  });

  it("opens no canary file of the home directory, writes nothing there, and prints no canary value", async () => {
    const [root, h, traceDir] = [tempDir(), home(), tempDir("rdd-cli-init-trace-")];
    write(h, ".claude/.credentials.json", '{"canary":"CANARY-CREDENTIAL-VALUE"}\n');
    write(h, ".claude.json", '{"canary":"CANARY-CONFIG-VALUE"}\n');
    const before = snapshot(h);
    const trace = path.join(traceDir, "trace.jsonl");
    const result = await exec(process.execPath, ["--import", fsTracePath, binPath, ...["init", ...AGENT]], {
      cwd: root,
      env: { ...env(h), RDD_FS_TRACE: trace, CANARY_ENV: "CANARY-ENV-VALUE" },
      viaNode: false,
    });
    expect(result.code).toBe(0);
    expect(snapshot(h)).toEqual(before);
    expect(`${result.stdout}${result.stderr}`).not.toMatch(/CANARY/);
    const touched = readFileSync(trace, "utf8").trim().split("\n").map((l) => (JSON.parse(l) as { path: string }).path);
    expect(touched.length).toBeGreaterThan(0);
    expect(touched.filter((p) => p.startsWith(h))).toEqual([]);
    for (const name of files(root)) expect(readFileSync(path.join(root, name)).toString("utf8")).not.toMatch(/CANARY/);
  });

  describe("interruption at integration steps, by SIGINT and SIGTERM", () => {
    async function interrupted(point: string, signal: "SIGINT" | "SIGTERM"): Promise<{ root: string; home: string; result: Finished }> {
      const [root, h, scratch] = [tempDir(), home(), tempDir("rdd-cli-init-handshake-")];
      const paused = startPausedInit(root, point, path.join(scratch, "reached"), h, AGENT);
      await paused.reached;
      paused.child.kill(signal);
      return { root, home: h, result: await finish(paused.child) };
    }

    for (const signal of ["SIGINT", "SIGTERM"] as const) {
      for (const [label, rawPoint] of [
        ["after an integration directory", "dir:3"],
        ["an integration file's temporary file written but not linked", "temp:2"],
        ["the manifest's temporary file written but not linked", "temp:MANIFEST"],
      ] as const) {
        it(`${signal} ${label}: the interruption outcome with attributed entries, no manifest, nothing partial, and a rerun converges`, async () => {
          const h0 = home();
          const clean = await reference(h0);
          const point = rawPoint.replace("MANIFEST", String(clean.bytes.size));
          const { root, home: h, result } = await interrupted(point, signal);

          if (signal === "SIGINT") expect(result).toMatchObject({ code: 130, signal: null });
          else expect(result).toMatchObject({ code: null, signal: "SIGTERM" });
          expect(result.stderr).toContain("rdd: error: initialization was interrupted\n");
          expect(result.stderr).toContain('No manifest was written by this run. Run "rdd init" again to complete the initialization.\n');
          expect(result.stderr).toMatch(/\(claude-code\)\n/);
          expect(result.stdout).toBe("");

          const names = tree(root);
          expect(names.filter((n) => n.endsWith(".tmp")), "no temporary file").toEqual([]);
          expect(names.includes(path.join(".rdd", "manifest.json")), "no manifest").toBe(false);
          for (const [name, bytes] of clean.bytes) {
            const file = path.join(root, name);
            if (existsSync(file)) expect(maskCreatedDay(name, readFileSync(file)).equals(maskCreatedDay(name, bytes)), `${name} is complete`).toBe(true);
          }
          const listed = result.stderr.split("Created before the interruption:\n")[1]?.split("\nNo manifest")[0]?.split("\n").map((l) => l.trim().replace(/ \(claude-code\)$/, "").replace(/\/$/, "")) ?? [];
          for (const entry of listed.filter((l) => l !== "")) expect(names, entry).toContain(entry);

          const rerun = await rdd(["init", ...AGENT], { cwd: root, home: h });
          expect(rerun.code).toBe(0);
          expect(tree(root)).toEqual(clean.names);
          for (const [name, bytes] of clean.bytes) expect(maskCreatedDay(name, readFileSync(path.join(root, name))).equals(maskCreatedDay(name, bytes)), name).toBe(true);
        });
      }

      it(`${signal} after the manifest was linked: success, exit 0, a valid manifest listing the integration, and a rerun is already initialized`, async () => {
        const { root, home: h, result } = await interrupted("after-manifest-link", signal);
        expect(result.code).toBe(0);
        expect(result.signal).toBe(null);
        expect(result.stdout).toContain("and integration claude-code");
        expect(result.stderr).toBe("");
        const manifest = JSON.parse(readFileSync(path.join(root, ".rdd", "manifest.json"), "utf8")) as { integrations: Array<{ id: string }> };
        expect(manifest.integrations.map((i) => i.id)).toEqual(["claude-code"]);
        expect((await rdd(["init"], { cwd: root, home: h })).stdout).toContain("Already initialized with methodology");
      });
    }
  });

  it("30 overlapping pairs with the integration: nothing partial or overwritten, at most one manifest creation, and a rerun converges", async () => {
    const h = home();
    const clean = await reference(h);
    for (let iteration = 0; iteration < 30; iteration++) {
      const root = tempDir();
      const results = await Promise.all([rdd(["init", ...AGENT], { cwd: root, home: h }), rdd(["init", ...AGENT], { cwd: root, home: h })]);
      for (const result of results) {
        expect([0, 1], `iteration ${iteration}`).toContain(result.code);
        if (result.code === 1) {
          // A failure is reported (with a path) or a plan was refused, or the other run won and this one was refused as initialized.
          expect(result.stderr, `iteration ${iteration}`).toMatch(/rdd: error: (cannot create "[^"]+": |initialization refused|the project is already initialized)/);
          expect(result.stdout).toBe("");
        } else {
          expect(result.stdout, `iteration ${iteration}`).toMatch(/Initialized with methodology|Already initialized with methodology/);
        }
      }
      const creators = results.filter((r) => r.code === 0 && /Created:\n[\s\S]*\.rdd\/manifest\.json\n/.test(r.stdout));
      expect(creators.length, `iteration ${iteration}`).toBeLessThanOrEqual(1);
      expect(tree(root).filter((n) => n.endsWith(".tmp")), `iteration ${iteration}`).toEqual([]);
      for (const [name, bytes] of clean.bytes) {
        const file = path.join(root, name);
        if (existsSync(file) && name !== ".rdd/manifest.json") expect(readFileSync(file).equals(bytes), `${iteration} ${name}`).toBe(true);
      }
      const manifestFile = path.join(root, ".rdd", "manifest.json");
      if (existsSync(manifestFile)) expect(readFileSync(manifestFile).equals(clean.bytes.get(".rdd/manifest.json") ?? Buffer.alloc(0)), `iteration ${iteration}`).toBe(true);
      // The manifest is written last: with it the tree is complete; without it a rerun completes the tree.
      if (!existsSync(manifestFile)) expect((await rdd(["init", ...AGENT], { cwd: root, home: h })).code, `iteration ${iteration} rerun`).toBe(0);
      expect(tree(root), `iteration ${iteration}`).toEqual(clean.names);
      for (const [name, bytes] of clean.bytes) expect(readFileSync(path.join(root, name)).equals(bytes), `${iteration} ${name} at the end`).toBe(true);
    }
  }, 240_000);
});
