import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { ownRoot, removeOwnRoots } from "./support/own-root.js";
import { assertFixturesUnchanged, shared } from "./support/shared.js";

// Story v2/004, slice 1 (PC-1, plan §2.3 and §8.1; AC-027 first part; FR-025, R-2, R-3): the early installed-package feasibility
// gate. The staged tarball (the shared candidate) is installed offline by the existing procedure; FROM THE INSTALLATION, under the
// toolchain's Node.js, the vendored node-pty loads, starts the account's login shell on a pseudo-terminal, resizes it, lists the
// session's processes with `/bin/ps -t`, hangs them up, force-kills survivors, and the listing ends empty. If this fails, Implement stops
// and the decision returns to the Product Owner (no later slice starts). macOS arm64 and a pseudo-terminal are required: where
// either is missing the test fails visibly (AC-033), it is never skipped.

vi.setConfig({ testTimeout: 60_000 });
afterAll(() => {
  removeOwnRoots();
  assertFixturesUnchanged();
});

const PROBE = String.raw`
import { createRequire } from "node:module";
import { execFile } from "node:child_process";
import os from "node:os";
const [packageDirectory, cwd, home] = process.argv.slice(2);
const require = createRequire(packageDirectory + "/");
const pty = require(packageDirectory + "/lib/node-pty/lib/index.js");
const result = { loaded: typeof pty.spawn === "function" };
const listing = (tty) => new Promise((resolve) => {
  execFile("/bin/ps", ["-t", tty, "-o", "pid=,pgid=,stat="], { timeout: 1000 }, (error, stdout) => {
    if (error && error.code !== 1) return resolve(undefined);
    resolve(stdout.split("\n").map((line) => line.trim().split(/\s+/)).filter((fields) => fields.length === 3).map(([pid, pgid, stat]) => ({ pid: Number(pid), pgid: Number(pgid), stat })));
  });
});
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let output = "";
const shell = os.userInfo().shell;
const term = pty.spawn(shell, ["-l"], { name: "xterm-256color", cols: 80, rows: 24, cwd, encoding: null, env: { HOME: home, ZDOTDIR: home, PATH: "/usr/bin:/bin:/usr/sbin:/sbin", TERM: "xterm-256color", LANG: "en_US.UTF-8" } });
term.onData((chunk) => { output += Buffer.from(chunk).toString("utf8"); });
let exited;
const exit = new Promise((resolve) => term.onExit((event) => { exited = event; resolve(event); }));
// The terminal's name is this probe's only while its shell runs on it (Q-058): macOS hands a freed name to the next terminal at once, so
// a listing without the running shell holds nothing of the probe's and nothing in it is ever signalled.
const own = async () => {
  if (exited !== undefined) return [];
  const listed = await listing(tty);
  if (listed === undefined) return undefined;
  return exited === undefined && listed.some((entry) => entry.pid === term.pid && !entry.stat.startsWith("Z")) ? listed : [];
};
const waitFor = async (pattern, ms = 8000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (pattern.test(output)) return true; await sleep(25); }
  return false;
};
const tty = term.ptsName.replace(/^\/dev\//, "");
result.tty = tty;
output = "";
term.write("stty size; echo MARK1\n");
result.firstSize = await waitFor(/24 80\r?\n[\s\S]*MARK1/);
output = "";
term.resize(100, 30);
term.write("stty size; echo MARK2\n");
result.resized = await waitFor(/30 100\r?\n[\s\S]*MARK2/);
result.idle = (await own())?.length;
output = "";
term.write("sleep 300\n");
let busy;
for (let i = 0; i < 200 && (busy === undefined || busy.length < 2); i += 1) { await sleep(25); busy = await own(); }
result.busy = busy?.length;
const groups = [...new Set((busy ?? []).map((entry) => entry.pgid))];
for (const group of groups) { try { process.kill(-group, "SIGHUP"); process.kill(-group, "SIGCONT"); } catch {} }
let remaining = await own();
for (let i = 0; i < 10 && remaining !== undefined && remaining.length > 0; i += 1) { await sleep(100); remaining = await own(); }
result.afterHangup = remaining?.length;
for (const entry of remaining ?? []) { try { process.kill(entry.pid, "SIGKILL"); } catch {} }
remaining = await own();
for (let i = 0; i < 10 && remaining !== undefined && remaining.length > 0; i += 1) { await sleep(100); remaining = await own(); }
result.afterKill = remaining?.length;
await Promise.race([exit, sleep(3000)]);
result.exited = exited !== undefined;
if (exited === undefined) { try { term.kill(); } catch {} }
process.stdout.write(JSON.stringify(result));
process.exit(0);
`;

describe("node-pty from the installed package (the early feasibility gate)", () => {
  it("runs on macOS arm64 with a pseudo-terminal available (a missing prerequisite fails visibly, it does not skip)", () => {
    expect(process.platform, "pseudo-terminal tests need macOS").toBe("darwin");
    expect(process.arch, "the shipped native component is darwin-arm64 only").toBe("arm64");
    expect(statSync("/bin/ps").isFile()).toBe(true);
  });

  it("ships spawn-helper executable and pty.node as a regular file in the installation, and nothing else of node-pty's other platforms", () => {
    const installed = path.join(shared().global.packageDirectory, "lib", "node-pty");
    expect(statSync(path.join(installed, "prebuilds", "darwin-arm64", "spawn-helper")).mode & 0o111).not.toBe(0);
    expect(statSync(path.join(installed, "prebuilds", "darwin-arm64", "pty.node")).mode & 0o111).toBe(0);
    const listed = spawnSync("/usr/bin/find", [installed, "-type", "f"], { encoding: "utf8" }).stdout.split("\n").filter((line) => line.length > 0).map((line) => path.relative(installed, line)).sort();
    expect(listed).toEqual(["LICENSE", "lib/eventEmitter2.js", "lib/index.js", "lib/terminal.js", "lib/unixTerminal.js", "lib/utils.js", "package.json", "prebuilds/darwin-arm64/pty.node", "prebuilds/darwin-arm64/spawn-helper", "prebuilds/linux-arm64/pty.node", "prebuilds/linux-x64/pty.node"]);
  });

  it("loads node-pty, starts the login shell, resizes it, lists its processes by terminal, hangs them up, force-kills survivors and ends with an empty listing", () => {
    const work = ownRoot("pty-gate");
    const home = path.join(work, "home");
    const project = path.join(work, "project");
    mkdirSync(home);
    mkdirSync(project);
    const script = path.join(work, "probe.mjs");
    writeFileSync(script, PROBE);
    const run = spawnSync(process.execPath, [script, shared().global.packageDirectory, project, home], { encoding: "utf8", cwd: work, timeout: 45_000, env: { PATH: [path.dirname(process.execPath), "/usr/bin", "/bin"].join(path.delimiter) } });
    expect(run.status, run.stderr.slice(0, 400)).toBe(0);
    const result = JSON.parse(run.stdout) as Record<string, unknown>;
    expect(result["loaded"]).toBe(true);
    expect(String(result["tty"])).toMatch(/^ttys\d+$/);
    expect(result["firstSize"], "the first size is the spawn size (80 columns, 24 rows)").toBe(true);
    expect(result["resized"], "the resize reaches the shell (100 columns, 30 rows)").toBe(true);
    expect(result["idle"], "an idle login shell is the only process on its terminal").toBe(1);
    expect(result["busy"], "a foreground command adds a process on the terminal").toBeGreaterThanOrEqual(2);
    expect(result["afterKill"], "after the hang-up and the forced end, no process remains on the terminal").toBe(0);
    expect(result["exited"], "the shell is reaped").toBe(true);
  });

  it("can be asked to list the processes of a terminal that no longer exists without failing the host (ps exits 1 with no output)", () => {
    const run = spawnSync("/bin/ps", ["-t", "ttys9999", "-o", "pid=,pgid=,stat="], { encoding: "utf8" });
    expect(run.stdout.trim()).toBe("");
    expect(execFileSync("/bin/ps", ["-o", "pid="], { encoding: "utf8" }).length).toBeGreaterThan(0);
  });
});
