import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { AGENT_ADAPTERS } from "../src/index.js";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function sources(): Array<{ file: string; code: string }> {
  const dir = path.join(packageRoot, "src");
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".ts"))
    .map((e) => {
      const file = path.join(e.parentPath, e.name);
      const raw = readFileSync(file, "utf8");
      // Comments may mention forbidden things in order to forbid them.
      const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "").replace(/\s\/\/.*$/gm, "");
      return { file: path.relative(packageRoot, file), code };
    });
}

function importedModules(code: string): string[] {
  const found: string[] = [];
  for (const m of code.matchAll(/(?:from|import\(|require\()\s*["']([^"']+)["']/g)) found.push(m[1] ?? "");
  return found;
}

/** The one module that may execute a process (FR-023). */
const PROCESS_MODULE = path.join("src", "process.ts");

/** The one module that may look at the user's Claude Code settings, reading only (Story v3/006, exception E-2). */
const SETTINGS_MODULE = path.join("src", "claude-code-settings.ts");
/** The one module that may name `--settings`, session-only and for context reporting alone (Story v3/006, exception E-3). */
const REPORTING_MODULE = path.join("src", "claude-code-reporting.ts");
const INVOCATION_MODULE = path.join("src", "claude-code-invocation.ts");

/** Exactly two operations execute a process (FR-023): the version query and the agent start. */
const SPAWN_CALLS = 2;
// Story v2.2/004 (FR-014): `closeSync`, `openSync` and `readSync` read the first bytes of an executable on Linux before it is started (pinned by their own guard below).
const ALLOWED_FILESYSTEM_NAMES = ["access", "closeSync", "constants", "open", "openSync", "readSync", "stat"];

describe("Agents boundary (guard, plan §1.8)", () => {
  it("finds the Agents sources", () => {
    expect(sources().length).toBeGreaterThan(0);
  });

  it("ships exactly the claude-code and codex adapters, and no source imports from test/", () => {
    expect(AGENT_ADAPTERS.map((a) => a.id)).toEqual(["claude-code", "codex"]);
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/(^|\/)test(\/|$)/);
    }
  });

  it("has no terminal output, standard input, process termination or argument parsing", () => {
    for (const { file, code } of sources()) {
      for (const pattern of [/\bconsole\./, /process\s*\.\s*exit/, /process\s*\.\s*(stdout|stderr|stdin)/, /\bparseArgs\b/, /process\s*\.\s*argv/, /\bisTTY\b/, /\breadline\b/]) {
        expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });

  it("imports no network, readline, version-control, CLI, Studio or Sandbox modules, and executes processes only in the designated module", () => {
    const FORBIDDEN = [
      /^node:(http|https|http2|net|dns|dgram|tls|cluster|readline)(\/|$)/,
      /^(http|https|http2|net|dns|dgram|tls|cluster|readline)(\/|$)/,
      /(^|\/)(simple-git|isomorphic-git|nodegit|dugite)(\/|$)/,
      /^@rdd-toolkit\/(cli|studio|sandbox|test-reporter|schemas|methodology)(\/|$)/,
    ];
    for (const { file, code } of sources()) {
      for (const module of importedModules(code)) {
        for (const forbidden of FORBIDDEN) expect(module, `${file} imports ${module}`).not.toMatch(forbidden);
        if (/^(node:)?child_process(\/|$)/.test(module)) expect(file, `${file} imports ${module}`).toBe(PROCESS_MODULE);
      }
    }
  });

  it("has no version-control path logic", () => {
    for (const { file, code } of sources()) expect(code, file).not.toMatch(/["'`]\.git["'`/]/);
  });

  it("never writes, deletes, renames or links anything in the filesystem, and never writes to a stream", () => {
    const MUTATING =
      /\b(writeFile|writeFileSync|appendFile|appendFileSync|mkdir|mkdirSync|mkdtemp|mkdtempSync|rm|rmSync|rmdir|rmdirSync|unlink|unlinkSync|rename|renameSync|copyFile|copyFileSync|cp|cpSync|symlink|symlinkSync|link|linkSync|truncate|truncateSync|ftruncate|chmod|chown|utimes|futimes|createWriteStream|O_WRONLY|O_RDWR|O_CREAT|O_TRUNC|O_APPEND)\b/;
    // Story v3/007 (Product Owner's decision of 2026-12-18): the one exception is the native slash command handed to the agent in the rename declaration of the Claude Code adapter, in exactly
    // one place and in exactly one form. It is a string the agent runs, not a filesystem call: that module imports nothing but its own sibling modules, so it has no filesystem function to call.
    for (const { file, code } of sources()) {
      if (file !== INVOCATION_MODULE) {
        // Story v3/010: the id of the methodology command `rdd-rename-version` is a string that names a Skill, not a filesystem call; it is the only text of this word allowed, in exactly this form.
        expect(code.replaceAll("rdd-rename-version", ""), file).not.toMatch(MUTATING);
        continue;
      }
      expect([...code.matchAll(/\/rename\b/g)].length, "the native rename command is named once").toBe(1);
      expect(code).toContain("arguments: (id, name) => [\"-p\", `/rename ${name}`, \"--resume\", id],");
      expect(code.replace("`/rename ${name}`", "``"), file).not.toMatch(MUTATING);
      for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).toMatch(/^\.\//);
    }
  });

  it("allows filesystem imports only in the process module and, reading only, the Claude Code settings check (Story v3/006, E-2)", () => {
    for (const { file, code } of sources()) {
      if (file === PROCESS_MODULE || file === SETTINGS_MODULE) continue;
      for (const module of importedModules(code)) expect(module, `${file} imports ${module}`).not.toMatch(/^(node:)?fs(\/|$)/);
    }
    const code = sources().find(({ file }) => file === SETTINGS_MODULE)?.code ?? "";
    const imported = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']node:fs(?:\/promises)?["']/g)].flatMap((m) => (m[1] ?? "").split(",").map((n) => n.trim()));
    expect(imported.sort()).toEqual(["constants", "open"]);
    expect([...code.matchAll(/\bopen\s*\(([^)]*)\)/g)].map((m) => m[1])).toEqual(["file, constants.O_RDONLY | constants.O_NONBLOCK"]);
    // One key is asked about, by presence, and nothing else of a settings file is named or returned
    expect([...code.matchAll(/const KEY = "([^"]*)"/g)].map((m) => m[1])).toEqual(["statusLine"]);
    expect([...code.matchAll(/\bvalue\b\s*(\[|\.)/g)]).toEqual([]);
    expect(code).toContain("!Object.hasOwn(value, KEY)");
  });

  it("starts processes only in the designated module, only through spawn, never with a shell or an environment option", () => {
    const module = sources().find(({ file }) => file === PROCESS_MODULE);
    expect(module, "src/process.ts exists").toBeDefined();
    const code = module?.code ?? "";
    for (const { file, code: other } of sources()) {
      if (file === PROCESS_MODULE) continue;
      expect(other, file).not.toMatch(/(?<![.\w])(spawn|spawnSync|exec|execSync|execFile|execFileSync|fork)\s*\(/);
    }
    expect(code).not.toMatch(/(?<![.\w])(spawnSync|exec|execSync|execFile|execFileSync|fork)\s*\(/);
    expect(code).not.toMatch(/\bshell\s*:/);
    expect(code).not.toMatch(/\benv\s*:/);
    // The version query and the agent start.
    expect([...code.matchAll(/\bspawn\s*\(/g)].length).toBe(SPAWN_CALLS);
  });

  it("reads no stream of a child except the version query's standard output", () => {
    const code = sources().find(({ file }) => file === PROCESS_MODULE)?.code ?? "";
    // The version query pipes standard output only; standard input and error are ignored.
    expect([...code.matchAll(/"pipe"/g)].length).toBe(1);
    expect(code).toContain('stdio: ["ignore", "pipe", "ignore"]');
    expect([...code.matchAll(/\.(stdout|stderr|stdin)\b/g)].map((m) => m[1])).toEqual(["stdout"]);
    // The agent start attaches the Toolkit's own streams directly: nothing of it is read, buffered or parsed (FR-021).
    expect([...code.matchAll(/stdio:\s*"inherit"/g)].length).toBe(1);
    const start = /spawn\([^;]*stdio:\s*"inherit"[^;]*\)/.exec(code)?.[0] ?? "";
    expect(start).not.toBe("");
    expect(start).not.toMatch(/detached|shell|env\s*:/);
  });

  it("opens `/dev/tty` only to read, never makes it a controlling terminal, and never forces an interactive agent to end", () => {
    const all = sources();
    const process = all.find(({ file }) => file === PROCESS_MODULE)?.code ?? "";
    expect(process).toMatch(/open\(\s*"\/dev\/tty",\s*constants\.O_RDONLY \| constants\.O_NOCTTY\s*\)/);
    expect([...process.matchAll(/\bopen\s*\(/g)].length).toBe(1);
    for (const { file, code } of all) {
      if (file !== PROCESS_MODULE) expect(code, file).not.toMatch(/\/dev\/tty/);
    }
    // The session relays at most SIGTERM or SIGINT and sends no forced kill of its own.
    const session = all.find(({ file }) => file === path.join("src", "session.ts"))?.code ?? "";
    expect(session).not.toMatch(/SIGKILL|SIGSTOP|SIGHUP|SIGQUIT/);
    expect(session).not.toMatch(/\.kill\s*\(|process\.kill/);
  });

  it("limits filesystem reads to the search-path lookup and the terminal probe", () => {
    const code = sources().find(({ file }) => file === PROCESS_MODULE)?.code ?? "";
    const imported = [...code.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']node:fs(?:\/promises)?["']/g)].flatMap((m) => (m[1] ?? "").split(",").map((n) => n.trim()));
    expect(imported.sort()).toEqual(ALLOWED_FILESYSTEM_NAMES);
  });

  it("reads the first bytes of an executable in one place, read-only, and never writes or follows anything else (Story v2.2/004, FR-014)", () => {
    const code = sources().find(({ file }) => file === PROCESS_MODULE)?.code ?? "";
    expect([...code.matchAll(/\bopenSync\(([^)]*)\)/g)].map((m) => m[1])).toEqual(["executable, constants.O_RDONLY | constants.O_NONBLOCK"]);
    expect([...code.matchAll(/\breadSync\(/g)]).toHaveLength(1);
    expect([...code.matchAll(/\bprogramRefusal\(/g)].length).toBe(3); // its definition and the two starts
  });

  it("names no agent credential, configuration location or environment variable, and no permission, model, settings or sandbox flag, outside the two Claude Code reporting modules", () => {
    const CREDENTIALS = [/ANTHROPIC_/, /CLAUDE_CODE_/, /CLAUDE_CONFIG_DIR/, /\.credentials/, /\.claude\.json/, /Keychain/i, /\bHOME\b/, /process\s*\.\s*env\b(?!\s*\.\s*PATH)/];
    const FLAGS = [/--dangerously/, /--permission-mode/, /--allow/, /--settings/, /--setting-sources/, /--bare/, /--mcp-config/, /--add-dir/, /["']-p["']/, /--print/];
    // Story v3/006 (E-2, E-3): each of the two modules may name exactly what its purpose needs, and nothing more.
    const ALLOWED: Readonly<Record<string, readonly string[]>> = {
      [SETTINGS_MODULE]: [String(/CLAUDE_CONFIG_DIR/), String(/process\s*\.\s*env\b(?!\s*\.\s*PATH)/)],
      [REPORTING_MODULE]: [String(/--settings/)],
      // Story v3/007 (Product Owner's decision of 2026-12-18): print mode, only as the first argument of the rename declaration, in exactly one place
      [INVOCATION_MODULE]: [String(/["']-p["']/)],
    };
    for (const { file, code } of sources()) {
      for (const pattern of [...CREDENTIALS, ...FLAGS]) {
        if (ALLOWED[file]?.includes(String(pattern)) !== true) expect(code, `${file} matches ${pattern}`).not.toMatch(pattern);
      }
    }
    const invocation = sources().find(({ file }) => file === INVOCATION_MODULE)?.code ?? "";
    expect([...invocation.matchAll(/["']-p["']/g)].length, "print mode is named once").toBe(1);
    expect(invocation).toContain('["-p", `/rename ${name}`, "--resume", id]');
    const settings = sources().find(({ file }) => file === SETTINGS_MODULE)?.code ?? "";
    expect([...settings.matchAll(/process\s*\.\s*env\b(\[[^\]]*\])?/g)].map((m) => m[1])).toEqual(['["CLAUDE_CONFIG_DIR"]']);
    for (const { file, code } of sources()) if (file !== SETTINGS_MODULE) expect(code, file).not.toMatch(/settings(\.local)?\.json/);
  });

  it("names a flag only for the declared model, effort and conversation identity, and only in the adapter that declares it (Story v2/010, FR-014, FR-016; Story v3/002, AC-026)", () => {
    // One closed list per adapter module. Codex names one, `--no-daemon`, verified against a real Codex (Story v3/002, decision D15);
    // its model option is built with the id as one value and its effort override with a declared level, and both are asserted in codex.test.ts.
    const DECLARED: Readonly<Record<string, readonly string[]>> = {
      [path.join("src", "claude-code-invocation.ts")]: ["--effort", "--model", "--resume", "--session-id"],
      [path.join("src", "codex-invocation.ts")]: ["--no-daemon"],
      // Story v3/006 (decision D-4): session-only, for context reporting alone; its content is fixed by claude-code-reporting.test.ts.
      [REPORTING_MODULE]: ["--settings"],
    };
    // Not an agent's arguments: the version query, and the Toolkit's own option named in a usage message.
    const OWN = ["--version", "--prompt"];
    for (const { file, code } of sources()) {
      const flags = [...code.matchAll(/["'`](--[a-z][a-z-]*)["'`]/g)].map((match) => match[1] ?? "").filter((flag) => !OWN.includes(flag));
      expect([...new Set(flags)].sort(), file).toEqual(DECLARED[file] ?? []);
    }
  });

  it("declares runtime dependencies only on workspace packages, and only Core", () => {
    const pkg = JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
    expect(Object.keys(pkg.dependencies ?? {})).toEqual(["@rdd-toolkit/core"]);
  });
});
