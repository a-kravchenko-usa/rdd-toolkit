import { mkdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { COMMAND_OUTPUT_LIMIT, runAgentCommand } from "../src/process.js";
import { alive, shellScript, tempDir } from "./mocks.js";

// Story v3/007, Slice 2 (FR-009; AC-006): one command of the agent's own, run to its end and no further. Real child processes, no real agent.

const fast = { timeLimitMs: 5000, graceMs: 300 };

describe("running one command of the agent (Story v3/007, FR-009)", () => {
  it("passes each argument as one argument, with no shell, in the given directory, and keeps what the command says", async () => {
    const bin = tempDir();
    const cwd = tempDir();
    const mock = shellScript(bin, "agent", 'printf "%s|" "$@"; printf "\\n"; pwd');
    const args = ["-p", '/rename a b; $(touch pwned) `id` "q"', "--resume", "id"];
    const result = await runAgentCommand(mock, args, { ...fast, cwd });
    expect(result.kind).toBe("ended");
    if (result.kind !== "ended") return;
    expect(result.exitCode).toBe(0);
    const text = Buffer.from(result.output).toString("utf8");
    expect(text.split("\n")[0]).toBe(`${args.join("|")}|`);
    expect(text.split("\n")[1]).toBe(cwd);
    expect(await runAgentCommand("/bin/ls", [path.join(cwd, "pwned")], { ...fast, cwd }).then((r) => (r.kind === "ended" ? r.exitCode : -1))).not.toBe(0);
  });

  it("gives the command no standard input: a command that reads it ends at once, with nothing", async () => {
    const mock = shellScript(tempDir(), "agent", "cat; echo end");
    const started = Date.now();
    const result = await runAgentCommand(mock, [], { ...fast, cwd: tempDir() });
    expect(result.kind === "ended" && Buffer.from(result.output).toString("utf8")).toBe("end\n");
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("reports an exit status other than 0 and a signal, and keeps at most the output limit, reading and discarding the rest", async () => {
    const dir = tempDir();
    const failing = await runAgentCommand(shellScript(dir, "fails", "echo oops; exit 3"), [], { ...fast, cwd: dir });
    expect(failing).toMatchObject({ kind: "ended", exitCode: 3 });
    const loud = await runAgentCommand(shellScript(dir, "loud", "yes x | head -c 200000"), [], { ...fast, cwd: dir });
    expect(loud.kind === "ended" && loud.output.length).toBe(COMMAND_OUTPUT_LIMIT);
  });

  it("ends a command that does not end within the limit, and its whole process group, and says so", async () => {
    const dir = tempDir();
    const pidFile = path.join(dir, "pid");
    const mock = shellScript(dir, "hangs", `sleep 60 &\necho $! > '${pidFile}'\nwait`);
    const result = await runAgentCommand(mock, [], { timeLimitMs: 400, graceMs: 200, cwd: dir });
    expect(result.kind).toBe("timeout");
    const { readFileSync } = await import("node:fs");
    const pid = Number(readFileSync(pidFile, "utf8").trim());
    await expect.poll(() => alive(pid), { timeout: 3000 }).toBe(false);
  });

  it("ends the command when the abort signal fires, and starts nothing when it has already fired", async () => {
    const dir = tempDir();
    const mock = shellScript(dir, "waits", "sleep 30");
    const controller = new AbortController();
    const running = runAgentCommand(mock, [], { ...fast, cwd: dir, signal: controller.signal });
    setTimeout(() => controller.abort(), 150);
    expect((await running).kind).toBe("aborted");
    expect((await runAgentCommand(mock, [], { ...fast, cwd: dir, signal: controller.signal })).kind).toBe("aborted");
  });

  it("reports a command that cannot be started", async () => {
    const dir = tempDir();
    mkdirSync(path.join(dir, "folder"));
    expect(await runAgentCommand(path.join(dir, "missing"), [], { ...fast, cwd: dir })).toMatchObject({ kind: "spawn-error", code: "ENOENT" });
    expect((await runAgentCommand(path.join(dir, "folder"), [], { ...fast, cwd: dir })).kind).toBe("spawn-error");
  });
});
