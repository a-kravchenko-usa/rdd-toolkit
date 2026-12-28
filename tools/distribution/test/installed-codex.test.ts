import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { claim, launch } from "../src/document-run.js";
import type { Launched, Session } from "../src/document-run.js";
import { nextRequest } from "../src/commands-run.js";
import { observe } from "../src/harness/util.js";
import { ownRoot, removeOwnRoots, thaw } from "./support/own-root.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";

// Story v3/002, task 6.2 (FR-021, AC-027): the OpenAI Codex integration from the package that the existing offline procedure
// installed. The agent is a STAND-IN, an executable named `codex` on a search path that holds no other agent: it answers the
// version query and records what it was started with. No real agent, credential or model is involved, and nothing here is
// evidence of Codex compatibility. The Studio checks run outside the network block, like the other command checks.

vi.setConfig({ testTimeout: 120_000 });
afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
type Json = Record<string, unknown>;
type Start = { argv: string[]; cwd: string };

interface Machine {
  readonly home: string;
  readonly unrelated: string;
  readonly env: NodeJS.ProcessEnv;
  /** What the stand-in was started with, the version query excluded. */
  starts(): Start[];
}

function machine(label: string): Machine {
  const bin = realpathSync(ownRoot(`${label}-bin`));
  const record = path.join(bin, "record.jsonl");
  const executable = path.join(bin, "codex");
  writeFileSync(
    path.join(bin, "stand-in.cjs"),
    [
      'const fs = require("node:fs");',
      'if (process.argv[2] === "--version") { console.log("codex-cli 0.0.0 (a test double, not an agent)"); process.exit(0); }',
      `fs.appendFileSync(${JSON.stringify(record)}, JSON.stringify({ argv: process.argv.slice(2), cwd: fs.realpathSync(process.cwd()) }) + "\\n");`,
      "",
    ].join("\n"),
  );
  const quoted = (value: string): string => `'${value.replaceAll("'", "'\\''")}'`;
  writeFileSync(executable, `#!/bin/sh\nexec ${quoted(process.execPath)} ${quoted(path.join(bin, "stand-in.cjs"))} "$@"\n`);
  chmodSync(executable, 0o755);
  // Node by itself, through a link: Node's installation directory can hold a real agent.
  const nodeOnly = path.join(bin, "node-only");
  mkdirSync(nodeOnly);
  symlinkSync(process.execPath, path.join(nodeOnly, "node"));
  const home = ownRoot(`${label}-home`);
  return {
    home,
    unrelated: ownRoot(`${label}-elsewhere`),
    env: { HOME: home, ZDOTDIR: home, PATH: [bin, nodeOnly, "/usr/bin", "/bin", "/usr/sbin", "/sbin"].join(path.delimiter), LANG: "en_US.UTF-8" },
    starts: () => (existsSync(record) ? readFileSync(record, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Start) : []),
  };
}

function rdd(where: Machine, project: string, ...args: string[]) {
  return observe(process.execPath, [shared().global.script, "--cwd", project, ...args], { cwd: where.unrelated, env: where.env });
}

function newProject(label: string): string {
  const project = path.join(ownRoot(`${label}-project`), "project");
  mkdirSync(project);
  return realpathSync(project);
}

/** Where each agent's integration keeps its Skills, spelled in parts. */
const CLAUDE_SKILLS = path.join(".claude", "skills");
const CODEX_SKILLS = path.join(".agents", "skills");

describe("the Codex integration from the installed package (Story v3/002, AC-027)", () => {
  it("ships its adapter, and ships nothing beneath a folder named .agents or .codex", () => {
    const root = shared().global.packageDirectory;
    const files = readdirSync(root, { recursive: true, encoding: "utf8" });
    expect(files).toContain(path.join("lib", "agents", "dist", "codex.js"));
    expect(files.filter((file) => file.split(path.sep).some((segment) => segment === ".agents" || segment === ".codex"))).toEqual([]);
  });

  it("initializes a project with it, with every distributed Skill byte for byte the one Claude Code gets", () => {
    const where = machine("codex-init");
    const codex = newProject("codex-init");
    const claude = newProject("claude-init");
    expect(rdd(where, codex, "init", "--agent", "codex").exit).toBe(0);
    expect(rdd(where, claude, "init", "--agent", "claude-code").exit).toBe(0);
    const names = readdirSync(path.join(claude, CLAUDE_SKILLS)).sort();
    expect(names.length).toBeGreaterThan(8);
    expect(readdirSync(path.join(codex, CODEX_SKILLS)).sort()).toEqual(names);
    for (const name of names) expect(readFileSync(path.join(codex, CODEX_SKILLS, name, "SKILL.md")), name).toEqual(readFileSync(path.join(claude, CLAUDE_SKILLS, name, "SKILL.md")));
    expect(existsSync(path.join(codex, ".codex"))).toBe(false);
    expect(existsSync(path.join(codex, ".claude"))).toBe(false);
    expect(where.starts()).toEqual([]);
  });

  it("adds it to a project that already has Claude Code, and validate reports no error", () => {
    const where = machine("codex-add");
    const project = newProject("codex-add");
    expect(rdd(where, project, "init", "--agent", "claude-code").exit).toBe(0);
    const added = rdd(where, project, "init", "--agent", "codex");
    expect(added.exit, added.stderr).toBe(0);
    const manifest = JSON.parse(readFileSync(path.join(project, ".rdd", "manifest.json"), "utf8")) as { integrations: Array<{ id: string }> };
    expect(manifest.integrations.map((item) => item.id)).toEqual(["claude-code", "codex"]);
    const validated = rdd(where, project, "validate");
    expect(validated.exit, validated.stdout).toBe(0);
    expect(validated.stdout).toContain("No errors found.");
  });

  it("detects the stand-in through rdd agents, and finds no Claude Code on this search path", () => {
    const where = machine("codex-agents");
    const listed = rdd(where, newProject("codex-agents"), "agents");
    expect(listed).toMatchObject({ exit: 0, stdout: "claude-code  Claude Code   not found\ncodex        OpenAI Codex  available    codex-cli 0.0.0 (a test double, not an agent)\n" });
    expect(where.starts()).toEqual([]);
  });

  it("starts it with the required launch argument, with and without a prompt, and refuses a prompt that could be a subcommand", () => {
    const where = machine("codex-start");
    const project = newProject("codex-start");
    expect(rdd(where, project, "init", "--agent", "codex").exit).toBe(0);
    expect(rdd(where, project, "agent", "codex").exit).toBe(0);
    expect(rdd(where, project, "agent", "codex", "--prompt", "look at  the export").exit).toBe(0);
    const refused = rdd(where, project, "agent", "codex", "--prompt", "resume");
    expect(refused.exit).toBe(2);
    expect(where.starts()).toEqual([
      { argv: ["--no-daemon"], cwd: project },
      { argv: ["--no-daemon", "--", "look at  the export"], cwd: project },
    ]);
  });
});

describe("Studio from the installed package, sending to a stand-in Codex (macOS, outside the network block; Story v3/002)", () => {
  const studioIt = process.platform === "darwin" && process.arch === "arm64" ? it : it.skip;

  async function withStudio<T>(where: Machine, project: string, body: (session: Session) => Promise<T>): Promise<T> {
    let started: Launched | undefined;
    let session: Session | undefined;
    try {
      started = await launch({ script: shared().global.script, project, home: where.home, unrelatedDirectory: where.unrelated }, where.env, undefined);
      session = await claim(started);
      return await body(session);
    } finally {
      session?.wire.destroy();
      if (started !== undefined && started.child.exitCode === null && started.child.signalCode === null) {
        started.child.kill("SIGTERM");
        await Promise.race([started.done, sleep(7000)]);
        if (started.child.exitCode === null && started.child.signalCode === null) started.child.kill("SIGKILL");
      }
    }
  }

  async function ask(session: Session, message: Json, answerType: string): Promise<Json | undefined> {
    const request = nextRequest();
    session.wire.send({ ...message, request });
    const find = (): Json | undefined => session.wire.texts.find((reply) => reply["type"] === answerType && reply["request"] === request);
    await session.wire.until(() => find() !== undefined, 20_000);
    return find();
  }

  const preview = (session: Session, text: string): Promise<Json | undefined> => ask(session, { type: "preview", revision: 1, agent: "codex", command: "rdd-fix", text }, "preview-result");
  const send = (session: Session, text: string, choices: Json): Promise<Json | undefined> =>
    ask(session, { type: "dispatch", agent: "codex", command: "rdd-fix", target: { kind: "version", path: "knowledge/ongoing/v1" }, destination: { kind: "new", model: null, effort: null, ...choices }, text, cols: 100, rows: 30 }, "dispatch-result");

  studioIt("sends the command by the Skill's path, with the required launch argument and the chosen effort and model", async () => {
    const where = machine("codex-studio");
    const project = newProject("codex-studio");
    expect(rdd(where, project, "init", "--agent", "codex").exit).toBe(0);
    const skill = `${project}/.agents/skills/rdd-fix/SKILL.md`;
    await withStudio(where, project, async (session) => {
      await session.wire.until(() => session.wire.texts.some((message) => message["type"] === "commands"));
      expect(await preview(session, "the export button")).toMatchObject({ outcome: "composed", prompt: `[$rdd-fix](${skill}) the export button` });
      expect(await preview(session, "keep $rdd-plan out")).toMatchObject({ outcome: "composed", notice: "Your text mentions $rdd-plan. Codex may load that Skill as well. Your text is sent as it is." });
      expect(await send(session, "the export button", {})).toMatchObject({ outcome: "started", agent: "codex" });
      await session.wire.until(() => where.starts().length >= 1, 15_000);
      expect(await send(session, "the export button", { effort: "high", modelId: "gpt-6-luna" })).toMatchObject({ outcome: "started", effort: "high", modelId: "gpt-6-luna" });
      await session.wire.until(() => where.starts().length >= 2, 15_000);
      expect(await send(session, "x", { effort: "ludicrous" })).toMatchObject({ outcome: "refused", reason: "choice" });
    });
    expect(where.starts()).toEqual([
      { argv: ["--no-daemon", "--", `[$rdd-fix](${skill}) the export button`], cwd: project },
      { argv: ["--no-daemon", "-c", "model_reasoning_effort=high", "--model=gpt-6-luna", "--", `[$rdd-fix](${skill}) the export button`], cwd: project },
    ]);
  });

  studioIt("sends nothing in a project whose path holds a closing parenthesis, and says why", async () => {
    const where = machine("codex-refused");
    const source = newProject("codex-refused");
    expect(rdd(where, source, "init", "--agent", "codex").exit).toBe(0);
    const copy = path.join(path.dirname(source), "My App (copy)");
    cpSync(source, copy, { recursive: true });
    thaw(copy);
    const project = realpathSync(copy);
    await withStudio(where, project, async (session) => {
      await session.wire.until(() => session.wire.texts.some((message) => message["type"] === "commands"));
      expect(await preview(session, "the export button")).toMatchObject({ outcome: "refused", reason: expect.stringContaining('the project\'s path contains a closing parenthesis ")"') as unknown });
      expect(await send(session, "the export button", {})).toMatchObject({ outcome: "refused", reason: "command-unavailable" });
    });
    expect(where.starts()).toEqual([]);
  });
});
