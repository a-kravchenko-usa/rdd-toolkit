// Runs in its own process with --expose-gc (the single memory check of plan PD-6): one session at the largest size, filled past its scrollback.
// Prints the growth of the heap plus array buffers, after a full collection before and after, as JSON.
import { mkdtempSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { setTimeout } from "node:timers";
import { loadFacility } from "../../../dist/server/terminal/facility.js";
import { resolveLimits } from "../../../dist/server/terminal/limits.js";
import { createSystemProcesses } from "../../../dist/server/terminal/processes.js";
import { TerminalSession } from "../../../dist/server/terminal/session.js";
import { systemShellPorts } from "../../../dist/server/terminal/shell.js";

const used = () => {
  globalThis.gc();
  globalThis.gc();
  const usage = process.memoryUsage();
  return usage.heapUsed + usage.arrayBuffers;
};
const work = realpathSync(mkdtempSync(path.join(os.tmpdir(), "rdd-mem-")));
const environment = { HOME: work, ZDOTDIR: work, PATH: "/usr/bin:/bin:/usr/sbin:/sbin", LANG: "en_US.UTF-8" };
const facility = await loadFacility();
if (!facility.available) throw new Error(`terminals unavailable: ${facility.reason}`);
const limits = resolveLimits();
const ports = {
  spawn: facility.spawn,
  processes: createSystemProcesses(limits.listingTimeoutMs, limits.listingSyncTimeoutMs, limits.listingOutputBytes),
  shell: { ...systemShellPorts, accountShell: () => "/bin/zsh", environment: () => environment },
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: () => Date.now(),
};
const before = used();
const started = TerminalSession.start({ id: "a".repeat(32), label: "Terminal 1", root: work, cols: 500, rows: 200, ports, limits });
if (!started.ok) throw new Error(started.reason);
const session = started.session;
let text = "";
session.onOutput((chunk) => {
  text = (text + chunk.toString("utf8")).slice(-4000);
});
const waitFor = async (needle) => {
  const began = Date.now();
  for (let i = 0; i < 3000 && !text.includes(needle); i += 1) await new Promise((resolve) => setTimeout(resolve, 20));
  if (!text.includes(needle)) throw new Error(`timed out waiting for ${JSON.stringify(needle)} after ${String(Date.now() - began)} ms; the last ${String(text.length)} characters seen: ${JSON.stringify(text.slice(-300))}`);
};
await waitFor("\x1b[?2004h");
const lines = 3000;
session.write(`for i in {1..${lines}}; do print -r -- "line $i ${"x".repeat(450)}"; done; echo FILL-DONE-MARK\n`);
await waitFor("FILL-DONE-MARK\r\n");
await session.snapshot();
const after = used();
await session.end();
process.stdout.write(JSON.stringify({ before, after, grown: after - before, lines }));
process.exit(0);
