// Runs INSIDE the container (plan §4.7): installs the tarball as a non-root user into a global-style prefix, makes the
// installation read-only, and runs every case of the matrix against the reference bundle made on the host. It prints
// one JSON line. It imports only the copied harness and Node built-ins; the repository is never mounted.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { CASES, classifyChecks, compareResults, freezeTree, installGlobalStyle, npmEnvironment, platformEvidence, runCase } from "/work/harness/index.js";

const checks = [];
const check = (id, passed, detail) => checks.push({ id, status: passed ? "passed" : "failed", detail });
const root = path.join(os.tmpdir(), "rdd-linux-run");
const reference = JSON.parse(readFileSync("/work/reference.json", "utf8"));

check("non-root-user", typeof process.getuid === "function" && process.getuid() !== 0, `uid ${String(process.getuid?.())}`);
// The kernel may list inert virtual devices (tunnel and similar) that are down; what matters is that no interface other than loopback is up.
const interfaces = readFileSync("/proc/net/dev", "utf8").split("\n").slice(2).map((line) => line.split(":")[0].trim()).filter(Boolean);
const state = (name) => { try { return readFileSync(`/sys/class/net/${name}/operstate`, "utf8").trim(); } catch { return "unknown"; } };
const up = interfaces.filter((name) => name !== "lo" && state(name) !== "down");
check("only-loopback-interface", up.length === 0, `interfaces: ${interfaces.map((name) => `${name}(${state(name)})`).join(", ")}; up other than loopback: ${up.join(", ") || "none"}`);
const connectOutcome = await new Promise((resolve) => {
  const socket = net.connect({ host: "192.0.2.1", port: 80 });
  socket.setTimeout(3000, () => { socket.destroy(); resolve("timeout"); });
  socket.on("connect", () => { socket.destroy(); resolve("connected"); });
  socket.on("error", (error) => resolve(`error ${error.code}`));
});
check("non-loopback-connection-fails", connectOutcome !== "connected", `a connection to a non-loopback address: ${connectOutcome}`);

let installation;
try {
  installation = installGlobalStyle("/work/rdd-toolkit-2.1.0.tgz", path.join(root, "prefix"), npmEnvironment(path.join(root, "home")));
  check("install-offline-from-tarball", true, "global-style install with the registry unreachable");
  freezeTree(installation.root);
  check("installation-made-read-only", true, "every command ran against a read-only installation");
} catch (error) {
  check("install-offline-from-tarball", false, String(error.message).slice(0, 300));
}
if (installation !== undefined) {
  const subject = { label: "installed", node: process.execPath, script: installation.script };
  for (const definition of CASES) {
    const mine = runCase(definition, subject, path.join(root, "cases"));
    const expected = reference[definition.id];
    const differences = expected === undefined ? [`no reference for ${definition.id}`] : compareResults(mine, expected);
    const exits = mine.observations.map((observation) => observation.exit);
    const exitsMatch = JSON.stringify(exits) === JSON.stringify(definition.exits);
    check(`case:${definition.id}`, differences.length === 0 && exitsMatch, differences.slice(0, 3).join("; ") + (exitsMatch ? "" : ` exits ${JSON.stringify(exits)}`));
  }
}
const mountinfo = readFileSync("/proc/self/mountinfo", "utf8").split("\n").filter(Boolean).map((line) => line.split(" ")[4]);
const spawned = (command, args) => { const r = spawnSync(command, args, { encoding: "utf8" }); return r.status === 0 ? r.stdout.trim() : null; };
const result = { checks, summary: classifyChecks(checks), platform: platformEvidence(process.execPath, "npm"), uid: process.getuid?.(), uname: spawned("uname", ["-a"]), mounts: mountinfo };
process.stdout.write(`${JSON.stringify(result)}\n`);
